import { BrowserRouter as Router, Link, Routes, Route } from 'react-router-dom';

import Home from './pages/Home.jsx';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import FoodAnalysis from './pages/FoodAnalysis.jsx';
import DietPlan from './pages/DietPlan.jsx';
import About from './pages/About.jsx';
import FoodSearch from './pages/FoodSearch.jsx';
import SelfieCheck from './pages/SelfieCheck.jsx';

function App() {
  return (
    <Router>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/analyze" element={<FoodAnalysis />} />
          <Route path="/search" element={<FoodSearch />} />
          <Route path="/diet-plan" element={<DietPlan />} />
          <Route path="/health-check" element={<SelfieCheck />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={
            <div className="mx-auto max-w-2xl px-4 py-20 text-center">
              <h1 className="text-4xl font-bold text-gray-900 mb-5">Page not found</h1>
              <Link to="/" className="font-semibold text-emerald-700 underline">Go to the home page</Link>
            </div>
          } />
        </Routes>
      </main>
      <Footer />
    </Router>
  );
}

export default App;
