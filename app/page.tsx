import VerticalSiteMotion from '@/components/VerticalSiteMotion';
import CapitalaHeader from '@/components/CapitalaHeader';
import LoanSimulator from '@/components/LoanSimulator';
import BrandLogos from '@/components/BrandLogos';
import AboutUs from '@/components/AboutUs';
import InvestmentPortfolio from '@/components/InvestmentPortfolio';
import Testimonials from '@/components/Testimonials';
import Allocation from '@/components/Allocation';
import Process from '@/components/Process';
import Investors from '@/components/Investors';
import FAQs from '@/components/FAQs';
import Footer from '@/components/Footer';

export default function Home() {
  return <VerticalSiteMotion><CapitalaHeader /><main><BrandLogos /><LoanSimulator /><AboutUs /><InvestmentPortfolio /><Testimonials /><Allocation /><Process /><Investors /><FAQs /></main><Footer /></VerticalSiteMotion>;
}
