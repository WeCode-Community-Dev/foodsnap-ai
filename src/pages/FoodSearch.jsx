import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Loader, Info, Sparkles, TrendingUp } from 'lucide-react';
import { postApi } from '../api.js';

const FoodSearch = () => {
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState('');
  const [quantity, setQuantity] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState(null);
  const [error, setError] = useState('');
  const queryFromUrl = searchParams.get('q')?.trim();

  const handleSearch = useCallback(async (term, serving, signal) => {
    if (!term || !serving) {
      setError('Enter a food name and serving size.');
      return;
    }

    setIsSearching(true);
    setSearchResults(null);
    setError('');

    try {
      const result = await postApi('search-food', { searchTerm: term, quantity: serving }, signal);
      if (!signal?.aborted) setSearchResults(result);
    } catch (error) {
      if (!signal?.aborted) setError(error.message);
    } finally {
      if (!signal?.aborted) setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    if (!queryFromUrl) {
      setIsSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearchTerm(queryFromUrl);
    setQuantity('1 serving');
    const timer = setTimeout(() => handleSearch(queryFromUrl, '1 serving', controller.signal), 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [handleSearch, queryFromUrl]);

  const popularFoods = [
    { name: 'Apple', emoji: '🍎', category: 'Fruits' },
    { name: 'Banana', emoji: '🍌', category: 'Fruits' },
    { name: 'Chicken Breast', emoji: '🍗', category: 'Protein' },
    { name: 'Brown Rice', emoji: '🍚', category: 'Grains' },
    { name: 'Salmon', emoji: '🐟', category: 'Protein' },
    { name: 'Broccoli', emoji: '🥦', category: 'Vegetables' },
    { name: 'Avocado', emoji: '🥑', category: 'Fruits' },
    { name: 'Greek Yogurt', emoji: '🥛', category: 'Dairy' },
    { name: 'Oatmeal', emoji: '🥣', category: 'Grains' },
    { name: 'Almonds', emoji: '🌰', category: 'Nuts' },
    { name: 'Sweet Potato', emoji: '🍠', category: 'Vegetables' },
    { name: 'Spinach', emoji: '🥬', category: 'Vegetables' }
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 fade-in-section">
      {/* Enhanced Header */}
      <div className="text-center mb-16">
        <div className="flex justify-center mb-6">
          <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-4 rounded-2xl shadow-lg">
            <Search className="h-12 w-12 text-white" />
          </div>
        </div>
        <h1 className="text-5xl font-bold text-gray-900 mb-6">Food Nutrition Search</h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
          Enter a food and serving size for an AI estimate of its nutrition.
        </p>
      </div>

      {/* Enhanced Search Form */}
      <div className="bg-white rounded-3xl shadow-2xl p-10 mb-12 border border-gray-100">
        <form className="space-y-8" onSubmit={(event) => {
          event.preventDefault();
          if (!isSearching) handleSearch(searchTerm.trim(), quantity.trim());
        }}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-3">
              <label htmlFor="search-food" className="block text-lg font-bold text-gray-700">
                What food are you looking for?
              </label>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-6 w-6" />
                <input
                  id="search-food"
                  type="text"
                  maxLength={120}
                  placeholder="e.g., Apple, Chicken Breast, Quinoa"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-6 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 text-lg"
                />
              </div>
            </div>

            <div className="space-y-3">
              <label htmlFor="search-quantity" className="block text-lg font-bold text-gray-700">
                Quantity/Serving Size
              </label>
              <input
                id="search-quantity"
                type="text"
                maxLength={80}
                placeholder="e.g., 1 medium, 200g, 1 cup"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-6 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 text-lg"
              />
            </div>
          </div>

          <div className="text-center">
            <button
              type="submit"
              disabled={isSearching}
              className="group inline-flex items-center justify-center px-12 py-5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold rounded-2xl hover:from-blue-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-xl hover:shadow-2xl transform hover:scale-105 text-lg"
            >
              {isSearching ? (
                <>
                  <Loader className="mr-3 h-6 w-6 animate-spin" />
                  Estimating Nutrition...
                </>
              ) : (
                <>
                  <Search className="mr-3 h-6 w-6 group-hover:animate-pulse" />
                  Search Nutrition Facts
                  <Sparkles className="ml-3 h-6 w-6 group-hover:animate-bounce" />
                </>
              )}
            </button>
          </div>
          {error && <p role="alert" className="text-center text-red-700">{error}</p>}
        </form>

        {/* Enhanced Popular Foods */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-bold text-gray-900">Popular Searches</h3>
            <TrendingUp className="h-6 w-6 text-emerald-500" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {popularFoods.map((food, index) => (
              <button
                key={index}
                onClick={() => {
                  setSearchTerm(food.name);
                  if (!quantity) setQuantity('1 serving');
                }}
                className="group p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl hover:from-blue-50 hover:to-indigo-50 transition-all duration-300 border border-gray-200 hover:border-blue-300 hover:shadow-lg transform hover:scale-105"
              >
                <div className="text-center">
                  <div className="text-3xl mb-2 group-hover:animate-bounce">{food.emoji}</div>
                  <div className="font-semibold text-gray-900 mb-1">{food.name}</div>
                  <div className="text-xs text-gray-500 font-medium">{food.category}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Enhanced Search Results */}
      {searchResults && (
        <div className="bg-white rounded-3xl shadow-2xl p-10 border border-gray-100">
          <div className="flex items-center mb-8">
            <div className="bg-blue-100 p-3 rounded-2xl mr-4">
              <Search className="h-8 w-8 text-blue-600" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-900">Nutrition Estimates</h2>
              <p className="text-gray-600">Estimated totals for the serving you entered.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Basic Info */}
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-200">
                <label className="text-sm font-bold text-blue-700 uppercase tracking-wide">Food Item</label>
                <p className="text-2xl font-bold text-gray-900 mt-2">{searchResults.foodItem}</p>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-200">
                <label className="text-sm font-bold text-purple-700 uppercase tracking-wide">Serving Size</label>
                <p className="text-xl font-bold text-gray-900 mt-2">{searchResults.quantity}</p>
              </div>

              <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-2xl p-6 border border-emerald-200">
                <label className="text-sm font-bold text-emerald-700 uppercase tracking-wide">Total Calories</label>
                <p className="text-4xl font-bold text-emerald-700 mt-2">{searchResults.calories} kcal</p>
              </div>
            </div>

            {/* Macronutrients */}
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Macronutrients</h3>

              <div className="space-y-4">
                <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-5 border border-blue-200">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-gray-700">Protein</span>
                    <span className="font-bold text-blue-600 text-xl">{searchResults.protein}g</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${Math.min((searchResults.protein / 50) * 100, 100)}%` }}></div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-orange-50 to-red-50 rounded-xl p-5 border border-orange-200">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-gray-700">Carbohydrates</span>
                    <span className="font-bold text-orange-600 text-xl">{searchResults.carbohydrates}g</span>
                  </div>
                  <div className="w-full bg-orange-200 rounded-full h-2 mt-2">
                    <div className="bg-orange-600 h-2 rounded-full" style={{ width: `${Math.min((searchResults.carbohydrates / 100) * 100, 100)}%` }}></div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-200">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-gray-700">Fat</span>
                    <span className="font-bold text-purple-600 text-xl">{searchResults.fat}g</span>
                  </div>
                  <div className="w-full bg-purple-200 rounded-full h-2 mt-2">
                    <div className="bg-purple-600 h-2 rounded-full" style={{ width: `${Math.min((searchResults.fat / 30) * 100, 100)}%` }}></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Nutrients */}
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Additional Nutrients</h3>

              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200">
                  <span className="font-semibold text-gray-700">Fiber</span>
                  <span className="font-bold text-green-600">{searchResults.fiber}g</span>
                </div>

                <div className="flex justify-between items-center p-4 bg-gradient-to-r from-red-50 to-rose-50 rounded-xl border border-red-200">
                  <span className="font-semibold text-gray-700">Sugar</span>
                  <span className="font-bold text-red-600">{searchResults.sugar}g</span>
                </div>

                <div className="flex justify-between items-center p-4 bg-gradient-to-r from-yellow-50 to-amber-50 rounded-xl border border-yellow-200">
                  <span className="font-semibold text-gray-700">Sodium</span>
                  <span className="font-bold text-yellow-600">{searchResults.sodium}mg</span>
                </div>

                <div className="flex justify-between items-center p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-200">
                  <span className="font-semibold text-gray-700">Vitamin C</span>
                  <span className="font-bold text-indigo-600">{searchResults.vitaminC}mg</span>
                </div>

                <div className="flex justify-between items-center p-4 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-xl border border-teal-200">
                  <span className="font-semibold text-gray-700">Calcium</span>
                  <span className="font-bold text-teal-600">{searchResults.calcium}mg</span>
                </div>

                <div className="flex justify-between items-center p-4 bg-gradient-to-r from-gray-50 to-slate-50 rounded-xl border border-gray-200">
                  <span className="font-semibold text-gray-700">Iron</span>
                  <span className="font-bold text-gray-600">{searchResults.iron}mg</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-200">
            <div className="flex items-start">
              <Info className="h-6 w-6 text-blue-600 mr-3 mt-1 flex-shrink-0" />
              <div>
                <p className="text-sm text-blue-700">
                  Nutrition values are AI estimates and vary with ingredients, preparation, and serving size.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FoodSearch;
