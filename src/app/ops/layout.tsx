export default function OpsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen bg-blue-50">
            <header className="bg-blue-600 text-white p-4 shadow">
                <h1 className="text-xl font-bold">Operations & Fulfillment</h1>
            </header>
            <main className="p-4 sm:p-6 lg:p-8">
                {children}
            </main>
        </div>
    );
}
