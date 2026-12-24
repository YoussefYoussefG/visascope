import { ExplorerClient } from "@/components/ExplorerClient";
import { getCountries, getExplorerData } from "@/lib/visaQueries";

export const revalidate = 3600;

interface HomePageProps {
  searchParams: Promise<{ passport?: string }>;
}

const DEFAULT_PASSPORT = "EGY";

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const requested = (params.passport ?? DEFAULT_PASSPORT).trim().toUpperCase();

  const [countries, requestedData] = await Promise.all([
    getCountries(),
    getExplorerData(requested),
  ]);

  const initialData =
    requestedData ??
    (requested !== DEFAULT_PASSPORT
      ? await getExplorerData(DEFAULT_PASSPORT)
      : null) ??
    (countries[0] ? await getExplorerData(countries[0].iso3) : null);

  if (!initialData) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Visa dataset is currently unavailable
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Please configure your Supabase environment variables and run{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">
            npm run seed
          </code>
          , or check network access to the Passport Index dataset.
        </p>
      </div>
    );
  }

  return <ExplorerClient countries={countries} initialData={initialData} />;
}
