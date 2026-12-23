import Header from '../sections/Header.jsx';
import Hero from '../sections/Hero.jsx';
import Assurances from '../sections/Assurances.jsx';
import Documents from '../sections/Documents.jsx';
import Process from '../sections/Process.jsx';
import About from '../sections/About.jsx';
import AppShowcase from '../sections/AppShowcase.jsx';
import Team from '../sections/Team.jsx';
import Verify from '../sections/Verify.jsx';
import Contact from '../sections/Contact.jsx';
import Footer from '../sections/Footer.jsx';

export default function Home() {
  return (
    <>
      <Header />
      <main id="main">
        <Hero />
        <Assurances />
        <Documents />
        <Process />
        <About />
        <AppShowcase />
        <Team />
        <Verify />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
