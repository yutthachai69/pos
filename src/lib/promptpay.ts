/**
 * PromptPay QR Code Payload Generator (EMVCo Standard)
 */

function crc16(data: string): string {
    let crc = 0xFFFF;
    for (let i = 0; i < data.length; i++) {
        crc ^= data.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++) {
            if ((crc & 0x8000) !== 0) {
                crc = (crc << 1) ^ 0x1021;
            } else {
                crc = crc << 1;
            }
        }
    }
    return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
}

export function generatePromptPayPayload(target: string, amount?: number): string {
    // Sanitize target (remove non-digits)
    const sanitizedTarget = target.replace(/\D/g, '');
    
    let targetId = '';
    let formattedTarget = '';

    if (sanitizedTarget.length === 10) {
        // Phone number
        targetId = '01'; // Tag 01 for Phone
        formattedTarget = '0066' + sanitizedTarget.substring(1); // 0812345678 -> 0066812345678
    } else if (sanitizedTarget.length === 13) {
        // ID Card / Tax ID
        targetId = '02'; // Tag 02 for Tax ID
        formattedTarget = sanitizedTarget;
    } else {
        return '';
    }

    const data = [
        '000201', // Tag 00: Payload Format Indicator (01)
        amount && amount > 0 ? '010212' : '010211', // Tag 01: Point of Initiation Method (11: Static, 12: Dynamic)
        '2937',   // Tag 29: Merchant Account Information (Length 37)
        '0016A000000677010111', //   Sub-Tag 00: AID (Length 16)
        targetId + '13' + formattedTarget, //   Sub-Tag 01/02: Target ID (Length 13)
        '5303764', // Tag 53: Transaction Currency (764 for THB)
        '5802TH',  // Tag 58: Country Code (TH)
    ];

    if (amount && amount > 0) {
        const amountStr = amount.toFixed(2);
        data.push('54' + amountStr.length.toString().padStart(2, '0') + amountStr); // Tag 54: Transaction Amount
    }

    const payload = data.join('') + '6304'; // Tag 63: CRC (Length 04)
    return payload + crc16(payload);
}

export function getQrImageUrl(payload: string, size: number = 300): string {
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(payload)}`;
}
