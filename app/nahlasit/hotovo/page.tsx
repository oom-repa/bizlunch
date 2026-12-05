import Link from "next/link";

export default async function ReportDonePage({ searchParams }: { searchParams: Promise<{ zpet?: string }> }) {
  const { zpet } = await searchParams;
  return (
    <div className="card">
      <p className="font-semibold">Díky, nahlášení jsme předali správci.</p>
      <Link href={zpet?.startsWith("/") ? zpet : "/"} className="mt-2 inline-block underline">
        Zpět
      </Link>
    </div>
  );
}
