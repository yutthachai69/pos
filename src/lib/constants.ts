/** Fraction of estimated_total charged upfront as a security buffer (มัดจำ) for online orders */
export const BUFFER_PERCENTAGE = 0.15;

/** Minimum order total for free delivery (online orders) */
export const FREE_DELIVERY_THRESHOLD = 500;

/** Flat delivery fee when below threshold */
export const DELIVERY_FEE = 50;

/** Maximum number of POS orders allowed per day (0 = unlimited) */
export const POS_DAILY_ORDER_LIMIT = 500;
