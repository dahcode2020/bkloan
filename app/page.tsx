import HomePage from '@/components/home/HomePage';
import VerticalSiteMotion from '@/components/VerticalSiteMotion';
import LoanSimulator from '@/components/LoanSimulator';
import FAQs from '@/components/FAQs';
import './home.css';

export default function Home() {
  return <VerticalSiteMotion><HomePage simulator={<LoanSimulator />} faq={<FAQs />} /></VerticalSiteMotion>;
}
