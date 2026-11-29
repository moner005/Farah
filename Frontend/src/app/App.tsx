import { Route, Routes } from 'react-router';

function FoundationScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-xl rounded-2xl bg-white p-8 text-center shadow-sm sm:p-12">
        <h1 className="text-4xl font-bold sm:text-5xl">فرح</h1>
        <p className="mt-4 text-base leading-8 sm:text-lg">
          مساحتكم لحجز قاعات الأفراح في اللاذقية
        </p>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="*" element={<FoundationScreen />} />
    </Routes>
  );
}
