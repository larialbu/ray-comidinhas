import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F3EB] px-4 text-center text-[#1A3A2A]">
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <p className="mt-2 text-sm text-[#5A6B61]">
        Não encontramos o que você procurava.
      </p>
      <Link
        href="/plano"
        className="mt-6 rounded-full bg-[#1A3A2A] px-6 py-3 text-sm font-semibold text-white"
      >
        Voltar para o Plano
      </Link>
    </div>
  );
}
