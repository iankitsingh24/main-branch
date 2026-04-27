export default function Loading() {
  return (
    <main className="min-h-[70vh] flex flex-col items-center justify-center">
      <div className="animate-spin w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full"></div>
      <p className="mt-4 text-gray-500 text-sm">Loading...</p>
    </main>
  );
}
