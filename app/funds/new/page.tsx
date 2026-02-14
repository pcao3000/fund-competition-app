import { NewFundForm } from "./new-fund-form";

export default function NewFundPage() {
  return (
    <main className="min-h-screen flex flex-col p-4 pb-20">
      <div className="max-w-lg mx-auto w-full">
        <h1 className="text-xl font-semibold tracking-tight text-tv-text">
          新規ファンド
        </h1>
        <NewFundForm />
      </div>
    </main>
  );
}
