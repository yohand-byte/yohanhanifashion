import React, { useState, useMemo } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, DollarSign, Package, Search, Filter, Download, ChevronDown, ChevronUp, Percent, Tag } from 'lucide-react';
import catalogDataJSON from './catalogData.json';

const CatalogueApp = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSexe, setSelectedSexe] = useState('all');
  const [selectedCategorie, setSelectedCategorie] = useState('all');
  const [viewMode, setViewMode] = useState('all'); // all, grossiste, club, detail
  const [sortBy, setSortBy] = useState('marge_grossiste_pct');
  const [sortOrder, setSortOrder] = useState('desc');
  const [expandedProduct, setExpandedProduct] = useState(null);
  const [currencyView, setCurrencyView] = useState('ILS');
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 50;

  const USD_TO_ILS = 3.03;
  const catalogData = catalogDataJSON;

  // Stats globales
  const stats = useMemo(() => {
    const validProducts = catalogData.filter(p => p.prix_grossiste);
    const totalProducts = catalogData.length;
    
    return {
      totalProducts,
      avgCostILS: (catalogData.reduce((sum, p) => sum + (p.prix_achat_ils || 0), 0) / validProducts.length).toFixed(2),
      avgCostUSD: (catalogData.reduce((sum, p) => sum + (p.prix_achat_usd || 0), 0) / validProducts.length).toFixed(2),
      avgGrossiste: (catalogData.reduce((sum, p) => sum + (p.prix_grossiste || 0), 0) / validProducts.length).toFixed(2),
      avgClub: (catalogData.reduce((sum, p) => sum + (p.prix_club || 0), 0) / validProducts.length).toFixed(2),
      avgDetail: (catalogData.reduce((sum, p) => sum + (p.prix_detail || 0), 0) / validProducts.length).toFixed(2),
      avgMarginGrossiste: (catalogData.reduce((sum, p) => sum + (p.marge_grossiste_pct || 0), 0) / validProducts.length).toFixed(1),
      avgMarginClub: (catalogData.reduce((sum, p) => sum + (p.marge_club_pct || 0), 0) / validProducts.length).toFixed(1),
      avgMarginDetail: (catalogData.reduce((sum, p) => sum + (p.marge_detail_pct || 0), 0) / validProducts.length).toFixed(1),
    };
  }, []);

  // Filtrer et trier
  const filteredProducts = useMemo(() => {
    let products = [...catalogData];
    
    if (searchTerm) {
      products = products.filter(p => 
        p.modele?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description_fr?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description_en?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.couleur?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (selectedSexe !== 'all') {
      products = products.filter(p => p.sexe === selectedSexe);
    }
    
    if (selectedCategorie !== 'all') {
      products = products.filter(p => p.sous_categorie === selectedCategorie);
    }

    // Filtrer par type de prix
    if (viewMode !== 'all') {
      const sortKey = viewMode === 'grossiste' ? 'marge_grossiste_pct' :
                      viewMode === 'club' ? 'marge_club_pct' : 'marge_detail_pct';
      products = products.filter(p => p[sortKey] != null);
    }
    
    products.sort((a, b) => {
      const aVal = a[sortBy] || 0;
      const bVal = b[sortBy] || 0;
      return sortOrder === 'desc' ? bVal - aVal : aVal - bVal;
    });
    
    return products;
  }, [searchTerm, selectedSexe, selectedCategorie, viewMode, sortBy, sortOrder]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * productsPerPage;
    return filteredProducts.slice(start, start + productsPerPage);
  }, [filteredProducts, currentPage]);

  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);

  // Analyse par sexe
  const sexeAnalysis = useMemo(() => {
    const map = new Map();
    catalogData.forEach(p => {
      const sexe = p.sexe || 'Non défini';
      if (!map.has(sexe)) {
        map.set(sexe, { name: sexe, count: 0, revenue: 0, margin: 0 });
      }
      const s = map.get(sexe);
      s.count++;
      s.revenue += p.prix_grossiste || 0;
      s.margin += p.marge_grossiste_ils || 0;
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, []);

  // Analyse par catégorie
  const categorieAnalysis = useMemo(() => {
    const map = new Map();
    catalogData.forEach(p => {
      const cat = p.sous_categorie || 'Autre';
      if (!map.has(cat)) {
        map.set(cat, { name: cat, count: 0, avgMargin: 0 });
      }
      const c = map.get(cat);
      c.count++;
      c.avgMargin += p.marge_grossiste_pct || 0;
    });
    return Array.from(map.values()).map(c => ({
      ...c,
      avgMargin: (c.avgMargin / c.count).toFixed(1)
    })).sort((a, b) => b.count - a.count).slice(0, 8);
  }, []);

  // Comparaison des prix
  const priceComparison = useMemo(() => {
    const sample = catalogData.slice(0, 20);
    return sample.map(p => ({
      modele: p.modele,
      Grossiste: p.prix_grossiste,
      Club: p.prix_club,
      Détail: p.prix_detail
    }));
  }, []);

  const COLORS = ['#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#3B82F6', '#EF4444', '#14B8A6', '#F97316'];

  const exportToCSV = () => {
    const headers = ['Modèle', 'Description', 'Couleur', 'Sexe', 'Catégorie', 'Coût USD', 'Coût ILS', 
                     'Prix Grossiste', 'Prix Club', 'Prix Détail', 'Marge Grossiste %', 'Marge Club %', 'Marge Détail %'];
    const rows = filteredProducts.map(p => [
      p.modele, p.description_fr, p.couleur, p.sexe, p.sous_categorie,
      p.prix_achat_usd, p.prix_achat_ils, p.prix_grossiste, p.prix_club, p.prix_detail,
      p.marge_grossiste_pct, p.marge_club_pct, p.marge_detail_pct
    ]);
    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'catalogue_analyse.csv';
    a.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-pink-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="mb-8 bg-white/10 backdrop-blur-xl rounded-3xl shadow-2xl p-6 md:p-10 border border-white/20">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-black text-white mb-3 tracking-tight">
                Collection Été 2026
              </h1>
              <p className="text-white/80 text-lg">
                {stats.totalProducts} produits • Analyse complète des prix et marges
              </p>
            </div>
            <div className="bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl p-6 shadow-xl">
              <p className="text-sm font-semibold text-amber-950 mb-1">Taux de change</p>
              <p className="text-3xl font-black text-amber-950">1 USD = {USD_TO_ILS} ₪</p>
              <button
                onClick={() => setCurrencyView(currencyView === 'ILS' ? 'USD' : 'ILS')}
                className="mt-3 text-sm bg-amber-950/20 hover:bg-amber-950/30 px-4 py-2 rounded-lg transition font-semibold"
              >
                Afficher en {currencyView === 'ILS' ? 'USD' : 'ILS'}
              </button>
            </div>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-purple-500 to-purple-700 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <p className="text-purple-100 font-semibold">Produits</p>
              <Package className="w-10 h-10 text-purple-200 opacity-60" />
            </div>
            <p className="text-4xl font-black text-white">{stats.totalProducts}</p>
            <p className="text-purple-200 text-sm mt-2">Références uniques</p>
          </div>
          
          <div className="bg-gradient-to-br from-pink-500 to-rose-600 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <p className="text-pink-100 font-semibold">Coût Moyen</p>
              <DollarSign className="w-10 h-10 text-pink-200 opacity-60" />
            </div>
            <p className="text-4xl font-black text-white">
              {currencyView === 'ILS' ? `${stats.avgCostILS} ₪` : `$${stats.avgCostUSD}`}
            </p>
            <p className="text-pink-200 text-sm mt-2">Transport inclus +8%</p>
          </div>
          
          <div className="bg-gradient-to-br from-orange-500 to-amber-600 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <p className="text-orange-100 font-semibold">Prix Grossiste</p>
              <TrendingUp className="w-10 h-10 text-orange-200 opacity-60" />
            </div>
            <p className="text-4xl font-black text-white">{stats.avgGrossiste} ₪</p>
            <p className="text-orange-200 text-sm mt-2">Marge {stats.avgMarginGrossiste}%</p>
          </div>
          
          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <p className="text-emerald-100 font-semibold">Prix Détail</p>
              <Percent className="w-10 h-10 text-emerald-200 opacity-60" />
            </div>
            <p className="text-4xl font-black text-white">{stats.avgDetail} ₪</p>
            <p className="text-emerald-200 text-sm mt-2">Marge {stats.avgMarginDetail}%</p>
          </div>
        </div>

        {/* Graphiques */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20">
            <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <Tag className="w-6 h-6" />
              Répartition par Sexe
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={sexeAnalysis}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={110}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {sexeAnalysis.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'rgba(0,0,0,0.9)', border: 'none', borderRadius: '12px', color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20">
            <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <TrendingUp className="w-6 h-6" />
              Top Catégories (Marge %)
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={categorieAnalysis} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis type="number" stroke="#fff" />
                <YAxis dataKey="name" type="category" stroke="#fff" width={120} style={{ fontSize: '12px' }} />
                <Tooltip contentStyle={{ background: 'rgba(0,0,0,0.9)', border: 'none', borderRadius: '12px' }} />
                <Bar dataKey="avgMargin" fill="#10B981" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Comparaison des prix */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 mb-8">
          <h3 className="text-2xl font-bold text-white mb-6">Comparaison Prix Grossiste / Club / Détail</h3>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={priceComparison}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="modele" stroke="#fff" style={{ fontSize: '11px' }} />
              <YAxis stroke="#fff" />
              <Tooltip contentStyle={{ background: 'rgba(0,0,0,0.9)', border: 'none', borderRadius: '12px' }} />
              <Legend />
              <Line type="monotone" dataKey="Grossiste" stroke="#F59E0B" strokeWidth={3} />
              <Line type="monotone" dataKey="Club" stroke="#8B5CF6" strokeWidth={3} />
              <Line type="monotone" dataKey="Détail" stroke="#10B981" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Filtres */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/60" />
              <input
                type="text"
                placeholder="Rechercher..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white/20 border border-white/30 rounded-xl text-white placeholder-white/50 focus:ring-2 focus:ring-purple-400 focus:outline-none"
              />
            </div>
            
            <select
              value={selectedSexe}
              onChange={(e) => setSelectedSexe(e.target.value)}
              className="px-4 py-3 bg-white/20 border border-white/30 rounded-xl text-white focus:ring-2 focus:ring-purple-400 focus:outline-none"
            >
              <option value="all" className="bg-gray-800">Tous les sexes</option>
              {Array.from(new Set(catalogData.map(p => p.sexe).filter(Boolean))).map(s => (
                <option key={s} value={s} className="bg-gray-800">{s}</option>
              ))}
            </select>
            
            <select
              value={selectedCategorie}
              onChange={(e) => setSelectedCategorie(e.target.value)}
              className="px-4 py-3 bg-white/20 border border-white/30 rounded-xl text-white focus:ring-2 focus:ring-purple-400 focus:outline-none"
            >
              <option value="all" className="bg-gray-800">Toutes catégories</option>
              {Array.from(new Set(catalogData.map(p => p.sous_categorie).filter(Boolean))).map(c => (
                <option key={c} value={c} className="bg-gray-800">{c}</option>
              ))}
            </select>

            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value)}
              className="px-4 py-3 bg-white/20 border border-white/30 rounded-xl text-white focus:ring-2 focus:ring-purple-400 focus:outline-none font-semibold"
            >
              <option value="all" className="bg-gray-800">Tous les produits</option>
              <option value="grossiste" className="bg-gray-800">Prix Grossiste</option>
              <option value="club" className="bg-gray-800">Prix Club</option>
              <option value="detail" className="bg-gray-800">Prix Détail</option>
            </select>
            
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-3 bg-white/20 border border-white/30 rounded-xl text-white focus:ring-2 focus:ring-purple-400 focus:outline-none"
            >
              <option value="marge_grossiste_pct" className="bg-gray-800">Marge Grossiste %</option>
              <option value="marge_club_pct" className="bg-gray-800">Marge Club %</option>
              <option value="marge_detail_pct" className="bg-gray-800">Marge Détail %</option>
              <option value="prix_grossiste" className="bg-gray-800">Prix Grossiste</option>
              <option value="prix_achat_ils" className="bg-gray-800">Coût ILS</option>
            </select>
          </div>
          
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-white/80 font-semibold">
              <span className="text-2xl font-black text-white">{filteredProducts.length}</span> produits • 
              Page {currentPage}/{totalPages}
            </p>
            <button
              onClick={exportToCSV}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl transition font-bold shadow-lg"
            >
              <Download className="w-5 h-5" />
              Exporter CSV
            </button>
          </div>
        </div>

        {/* Tableau */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl overflow-hidden border border-white/20 mb-6 shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gradient-to-r from-purple-600 to-pink-600">
                <tr>
                  <th className="text-left py-4 px-4 text-white font-bold">Modèle</th>
                  <th className="text-left py-4 px-4 text-white font-bold">Description</th>
                  <th className="text-left py-4 px-4 text-white font-bold">Couleur</th>
                  <th className="text-left py-4 px-4 text-white font-bold">Sexe</th>
                  <th className="text-left py-4 px-4 text-white font-bold">Catégorie</th>
                  <th className="text-right py-4 px-4 text-white font-bold">Coût {currencyView}</th>
                  <th className="text-right py-4 px-4 text-white font-bold">Grossiste</th>
                  <th className="text-right py-4 px-4 text-white font-bold">Club</th>
                  <th className="text-right py-4 px-4 text-white font-bold">Détail</th>
                  <th className="text-right py-4 px-4 text-white font-bold">Marge %</th>
                  <th className="text-center py-4 px-4 text-white font-bold">+</th>
                </tr>
              </thead>
              <tbody className="bg-white/5">
                {paginatedProducts.map((p, idx) => (
                  <React.Fragment key={p.modele}>
                    <tr 
                      className={`border-b border-white/10 hover:bg-white/10 cursor-pointer transition ${
                        idx % 2 === 0 ? 'bg-white/5' : 'bg-transparent'
                      }`}
                      onClick={() => setExpandedProduct(expandedProduct === p.modele ? null : p.modele)}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-purple-300">{p.modele}</td>
                      <td className="py-3 px-4 text-white max-w-xs truncate">{p.description_fr || p.description_en}</td>
                      <td className="py-3 px-4">
                        <span className="px-3 py-1 bg-pink-500/30 text-pink-200 rounded-full text-xs font-semibold">
                          {p.couleur}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-white font-semibold">{p.sexe}</td>
                      <td className="py-3 px-4 text-white/80 text-xs">{p.sous_categorie}</td>
                      <td className="py-3 px-4 text-right text-amber-300 font-bold">
                        {currencyView === 'ILS' ? `${p.prix_achat_ils?.toFixed(2)} ₪` : `$${p.prix_achat_usd?.toFixed(2)}`}
                      </td>
                      <td className="py-3 px-4 text-right text-orange-300 font-bold">{p.prix_grossiste?.toFixed(2)} ₪</td>
                      <td className="py-3 px-4 text-right text-purple-300 font-bold">{p.prix_club?.toFixed(2)} ₪</td>
                      <td className="py-3 px-4 text-right text-emerald-300 font-bold">{p.prix_detail?.toFixed(2)} ₪</td>
                      <td className="py-3 px-4 text-right">
                        <span className={`px-3 py-1 rounded-full font-bold text-xs ${
                          (p.marge_grossiste_pct || 0) > 55 ? 'bg-emerald-500/30 text-emerald-200' :
                          (p.marge_grossiste_pct || 0) > 50 ? 'bg-amber-500/30 text-amber-200' :
                          'bg-red-500/30 text-red-200'
                        }`}>
                          {p.marge_grossiste_pct?.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center text-white">
                        {expandedProduct === p.modele ? <ChevronUp className="w-5 h-5 inline" /> : <ChevronDown className="w-5 h-5 inline" />}
                      </td>
                    </tr>
                    {expandedProduct === p.modele && (
                      <tr className="bg-white/20 border-b border-white/10">
                        <td colSpan="11" className="py-6 px-6">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="bg-white/10 rounded-xl p-4">
                              <h4 className="font-bold text-white mb-3 text-lg">💰 Prix Grossiste</h4>
                              <p className="text-white/80 text-sm">Prix: <span className="font-bold text-orange-300">{p.prix_grossiste} ₪</span></p>
                              <p className="text-white/80 text-sm">Marge: <span className="font-bold text-emerald-300">{p.marge_grossiste_ils?.toFixed(2)} ₪ ({p.marge_grossiste_pct?.toFixed(1)}%)</span></p>
                            </div>
                            <div className="bg-white/10 rounded-xl p-4">
                              <h4 className="font-bold text-white mb-3 text-lg">🎟️ Prix Club</h4>
                              <p className="text-white/80 text-sm">Prix: <span className="font-bold text-purple-300">{p.prix_club} ₪</span></p>
                              <p className="text-white/80 text-sm">Marge: <span className="font-bold text-emerald-300">{p.marge_club_ils?.toFixed(2)} ₪ ({p.marge_club_pct?.toFixed(1)}%)</span></p>
                            </div>
                            <div className="bg-white/10 rounded-xl p-4">
                              <h4 className="font-bold text-white mb-3 text-lg">🏪 Prix Détail</h4>
                              <p className="text-white/80 text-sm">Prix: <span className="font-bold text-emerald-300">{p.prix_detail} ₪</span></p>
                              <p className="text-white/80 text-sm">Marge: <span className="font-bold text-emerald-300">{p.marge_detail_ils?.toFixed(2)} ₪ ({p.marge_detail_pct?.toFixed(1)}%)</span></p>
                            </div>
                          </div>
                          <div className="mt-4 bg-white/10 rounded-xl p-4">
                            <h4 className="font-bold text-white mb-2">👕 Tailles disponibles</h4>
                            <div className="flex flex-wrap gap-2">
                              {Object.entries(p.tailles || {}).map(([t, dispo]) => (
                                dispo && <span key={t} className="px-3 py-1 bg-blue-500/30 text-blue-200 rounded-lg text-xs font-bold">{t}</span>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        <div className="flex justify-center gap-3 mb-8">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white rounded-xl disabled:opacity-30 disabled:cursor-not-allowed transition font-bold backdrop-blur-xl"
          >
            ← Précédent
          </button>
          <span className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-black shadow-xl">
            {currentPage} / {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white rounded-xl disabled:opacity-30 disabled:cursor-not-allowed transition font-bold backdrop-blur-xl"
          >
            Suivant →
          </button>
        </div>

        {/* Footer */}
        <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 rounded-3xl p-8 shadow-2xl">
          <h3 className="text-2xl font-black text-white mb-4">✨ Résumé de l'Analyse</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-white">
            <div>
              <p className="font-bold mb-2 text-lg">📊 Collection</p>
              <p className="text-white/90">{stats.totalProducts} produits uniques</p>
              <p className="text-white/90">{sexeAnalysis.length} segments (sexe)</p>
            </div>
            <div>
              <p className="font-bold mb-2 text-lg">💰 Prix Moyens</p>
              <p className="text-white/90">Grossiste: {stats.avgGrossiste} ₪</p>
              <p className="text-white/90">Détail: {stats.avgDetail} ₪</p>
            </div>
            <div>
              <p className="font-bold mb-2 text-lg">📈 Marges Moyennes</p>
              <p className="text-white/90">Grossiste: {stats.avgMarginGrossiste}%</p>
              <p className="text-white/90">Détail: {stats.avgMarginDetail}%</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CatalogueApp;