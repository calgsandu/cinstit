import Link from "next/link";

export default function UserNotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-cinstit-secondary text-cinstit-brown p-6">
      <div className="text-center space-y-3">
        <p className="text-4xl font-anton">404</p>
        <p className="text-lg font-semibold">Utilizatorul nu exista</p>
        <Link
          href="/dashboard/utilizatori"
          className="inline-flex px-5 py-2 rounded-full border-2 border-cinstit-brown text-cinstit-brown font-semibold"
        >
          Înapoi la lista
        </Link>
      </div>
    </div>
  );
}
