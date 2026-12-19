import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Search, Utensils, Info, Smile, Menu, X } from 'lucide-react';

const navigation = [
  { to: '/', label: 'Home' },
  { to: '/analyze', label: 'Analyze Food', icon: Camera },
  { to: '/search', label: 'Search Food', icon: Search },
  { to: '/diet-plan', label: 'Diet Plan', icon: Utensils },
  { to: '/health-check', label: 'Selfie Check', icon: Smile },
  { to: '/about', label: 'About', icon: Info },
];

function NavigationLinks({ className, onNavigate }) {
  return navigation.map(({ to, label, icon: Icon }) => (
    <li key={to}>
      <Link to={to} className={className} onClick={onNavigate}>
        {Icon && <Icon aria-hidden="true" className="h-4 w-4 mr-1" />}
        {label}
      </Link>
    </li>
  ));
}

export default function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  return (
    <header className="bg-white shadow-md py-4">
      <nav aria-label="Main navigation" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
        <Link to="/" onClick={closeMobileMenu} className="flex items-center space-x-3 flex-shrink-0">
          <img
            src="https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=32&h=32&fit=crop"
            alt=""
            className="h-8 w-8 rounded-full"
          />
          <span className="text-xl sm:text-2xl font-bold text-gray-900 whitespace-nowrap">FoodSnap AI</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(open => !open)}
          className="md:hidden ml-auto text-gray-600 hover:text-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 rounded-md"
          aria-label="Toggle navigation"
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation"
        >
          {isMobileMenuOpen ? <X aria-hidden="true" className="h-6 w-6" /> : <Menu aria-hidden="true" className="h-6 w-6" />}
        </button>

        <ul className="hidden md:flex items-center space-x-4 lg:space-x-6">
          <NavigationLinks className="flex items-center whitespace-nowrap text-gray-600 hover:text-emerald-600 transition-colors duration-200 font-medium" />
        </ul>
      </nav>

      <nav
        id="mobile-navigation"
        aria-label="Mobile navigation"
        hidden={!isMobileMenuOpen}
        className="md:hidden bg-white shadow-lg py-4 border-t border-gray-200"
      >
        <ul className="flex flex-col items-center space-y-4">
          <NavigationLinks
            className="flex items-center text-gray-700 hover:text-emerald-600 transition-colors duration-200 font-medium"
            onNavigate={closeMobileMenu}
          />
        </ul>
      </nav>
    </header>
  );
}
