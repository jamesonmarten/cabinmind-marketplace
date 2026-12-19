/**
 * /calculator — Dev Cabin project cost calculator (lead-gen tool + pricing wizard).
 */
import Head from 'next/head';
import CalculatorApp from '../../components/calculator/CalculatorApp';

const URL = 'https://products.devcabin.tech/calculator';
const DESCRIPTION = 'Estimate a Dev Cabin project from published starting prices: websites, SEO and AI search, AI automation, CRM and AWS work for Southeast Wisconsin businesses and beyond.';

export default function CalculatorPage() {
  return (
    <>
      <Head>
        <title>Project Cost Calculator | Dev Cabin Technologies</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={URL} />
        <meta property="og:title" content="Project Cost Calculator | Dev Cabin Technologies" />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:url" content={URL} />
      </Head>
      <CalculatorApp />
    </>
  );
}
