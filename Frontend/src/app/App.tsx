import { Route, Routes } from 'react-router';

function FoundationScreen() {
  return (
    <main className="bg-ivory px-page flex min-h-screen items-center justify-center py-12">
      <div className="bg-surface shadow-card border-gold-light/60 w-full max-w-xl rounded-card border p-8 text-center sm:p-12">
        <h1 className="text-emerald-dark text-4xl font-bold sm:text-5xl">
          فرح
        </h1>
        <p className="text-muted mt-4 text-base leading-8 sm:text-lg">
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
