'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { InventoryItem } from '@/lib/sheets';
import { convertDriveImageUrl } from '@/lib/imageUtils';

export default function SelectPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedItemDetail, setSelectedItemDetail] = useState<InventoryItem | null>(null);
  const [showTypeFilter, setShowTypeFilter] = useState(false);
  const typeFilterRef = useRef<HTMLDivElement>(null);

  // Fetch items
  const fetchItems = async () => {
    try {
      setError(null);
      const response = await fetch('/api/items');
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Please authorize access to Google Sheets');
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch items');
      }
      const data = await response.json();
      setItems(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load items');
      console.error('Error fetching items:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchItems, 30000);
    return () => clearInterval(interval);
  }, []);

  // Close type filter dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (typeFilterRef.current && !typeFilterRef.current.contains(event.target as Node)) {
        setShowTypeFilter(false);
      }
    };

    if (showTypeFilter) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showTypeFilter]);

  // Get unique types for filter
  const types = Array.from(new Set(items.map((item) => item.Type).filter(Boolean))).sort();

  // Filter items
  const filteredItems = items.filter((item) => {
    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchesProduct = item.Product?.toLowerCase().includes(searchLower);
      const matchesMfg = item.Mfg?.toLowerCase().includes(searchLower);
      if (!matchesProduct && !matchesMfg) return false;
    }

    // Type filter (multiple selection)
    if (typeFilter.size > 0 && !typeFilter.has(item.Type)) return false;

    // Only show available items (Available = 'YES' or 'Y')
    const available = (item.Available || '').toUpperCase();
    if (available !== 'YES' && available !== 'Y') return false;

    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading items...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-red-600 mb-4">Error Loading Items</h2>
          <p className="text-gray-700 mb-4">{error}</p>
          <button
            onClick={fetchItems}
            className="w-full px-4 py-2 bg-sage text-white rounded-sm hover:bg-sage-dark transition-all font-medium"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Page Header */}
      <div className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl md:text-4xl font-display font-semibold text-foreground mb-2">
                Available Now
              </h1>
              <p className="text-muted font-body">
                Real pieces currently available for sourcing and coordination.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={fetchItems}
                className="px-4 py-2 text-sm font-medium text-foreground bg-white border border-border rounded-sm hover:bg-gray-50 transition-all"
                title="Refresh inventory (auto-refreshes every 30 seconds)"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-6">
          {/* Main Content */}
          <div className="flex-1">
            {/* Filters */}
            <div className="bg-white rounded-sm border border-border p-6 mb-6">
              {/* Type Filter - Kathy Kuo Style Dropdown */}
              <div className="relative" ref={typeFilterRef}>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-semibold text-gray-900 uppercase tracking-wide">
                    Filter by Type
                  </label>
                  <button
                    onClick={() => setShowTypeFilter(!showTypeFilter)}
                    className="text-xs text-gray-600 hover:text-gray-900 font-medium transition-colors flex items-center gap-1"
                  >
                    {showTypeFilter ? (
                      <>
                        Hide
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </>
                    ) : (
                      <>
                        Show {typeFilter.size > 0 && `(${typeFilter.size})`}
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </>
                    )}
                  </button>
                </div>
                {showTypeFilter && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-sm shadow-xl">
                    <div className="p-5 max-h-[400px] overflow-y-auto">
                      <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                        {types.map((type) => {
                          const isSelected = typeFilter.has(type);
                          return (
                            <label
                              key={type}
                              className="flex items-center cursor-pointer group py-1.5 transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => {
                                  const newFilter = new Set(typeFilter);
                                  if (e.target.checked) {
                                    newFilter.add(type);
                                  } else {
                                    newFilter.delete(type);
                                  }
                                  setTypeFilter(newFilter);
                                }}
                                className="w-4 h-4 text-sage border-gray-300 rounded focus:ring-sage focus:ring-2 cursor-pointer"
                              />
                              <span className={`ml-3 text-sm font-body ${
                                isSelected ? 'text-gray-900 font-semibold' : 'text-gray-700'
                              } group-hover:text-gray-900 transition-colors`}>
                                {type}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                    {typeFilter.size > 0 && (
                      <div className="border-t border-gray-200 px-5 py-3 bg-gray-50 flex items-center justify-between">
                        <span className="text-xs text-gray-600 font-semibold uppercase tracking-wide">
                          {typeFilter.size} type{typeFilter.size !== 1 ? 's' : ''} selected
                        </span>
                        <button
                          onClick={() => setTypeFilter(new Set())}
                          className="text-xs text-gray-600 hover:text-gray-900 font-medium underline transition-colors"
                        >
                          Clear All
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Results Count and View Toggle */}
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Showing {filteredItems.length} of {items.length} items
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setLoading(true);
                    fetchItems();
                  }}
                  disabled={loading}
                  className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
                  title="Refresh data from Google Sheet"
                >
                  <svg
                    className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  {loading ? 'Refreshing...' : 'Refresh'}
                </button>
                <span className="text-sm text-gray-600">View:</span>
                <div className="flex border border-gray-300 rounded-md overflow-hidden">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-sage text-white'
                        : 'bg-white text-foreground hover:bg-sage-light/20'
                    }`}
                    title="Grid view"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                      viewMode === 'list'
                        ? 'bg-sage text-white'
                        : 'bg-white text-foreground hover:bg-sage-light/20'
                    }`}
                    title="List view"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Items - Grid or List View */}
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredItems.map((item) => {
                  const available = (item.Available || '').toUpperCase();
                  const isAvailable = available === 'YES' || available === 'Y';

                  return (
                    <div
                      key={item.rowIndex}
                      className={`group relative bg-white rounded-xl border border-gray-200 transition-all duration-300 cursor-pointer hover:shadow-xl hover:-translate-y-1 overflow-hidden ${
                        !isAvailable ? 'opacity-60' : ''
                      }`}
                      onClick={() => setSelectedItemDetail(item)}
                    >
                      {/* Image */}
                      <div className="relative w-full h-56 bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden">
                        {item.Photo ? (
                          <img
                            src={convertDriveImageUrl(item.Photo)}
                            alt={item.Product}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            onError={(e) => {
                              const img = e.target as HTMLImageElement;
                              const parent = img.parentElement;
                              
                              // Check if placeholder already exists
                              if (parent?.querySelector('.image-placeholder')) {
                                img.style.display = 'none';
                                return;
                              }
                              
                              const originalUrl = item.Photo || '';
                              console.error('❌ Image failed:', item.Product, 'Failed URL:', img.src);
                              
                              // Try multiple fallback formats via proxy
                              if (originalUrl.includes('drive.google.com')) {
                                const fileIdMatch = originalUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
                                if (fileIdMatch) {
                                  const fileId = fileIdMatch[1];
                                  
                                  // Try different formats via our proxy
                                  if (img.src.includes('format=thumbnail') && !img.dataset.retried) {
                                    img.dataset.retried = 'true';
                                    console.log('🔄 Trying view format via proxy for:', item.Product);
                                    img.src = `/api/image-proxy?id=${fileId}&format=view`;
                                    return;
                                  } else if (img.src.includes('format=view') && !img.dataset.retried2) {
                                    img.dataset.retried2 = 'true';
                                    console.log('🔄 Trying download format via proxy for:', item.Product);
                                    img.src = `/api/image-proxy?id=${fileId}&format=download`;
                                    return;
                                  }
                                }
                              }
                              
                              // All attempts failed - show clean placeholder
                              img.style.display = 'none';
                              const placeholder = document.createElement('div');
                              placeholder.className = 'image-placeholder w-full h-full bg-gray-200 flex flex-col items-center justify-center text-gray-400';
                              placeholder.innerHTML = `
                                <svg class="w-12 h-12 mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <p class="text-xs text-gray-400">No Image</p>
                              `;
                              if (parent) {
                                parent.appendChild(placeholder);
                              }
                            }}
                            onLoad={() => {
                              // Remove any existing placeholder when image loads successfully
                              const img = event?.target as HTMLImageElement;
                              const parent = img?.parentElement;
                              const placeholder = parent?.querySelector('.image-placeholder');
                              if (placeholder) {
                                placeholder.remove();
                              }
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                            <svg className="w-12 h-12 mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <p className="text-xs text-gray-400">No Image</p>
                          </div>
                        )}
                        {!isAvailable && (
                          <div className="absolute top-3 right-3">
                            <span className="px-3 py-1 text-xs font-semibold rounded-full bg-red-500 text-white shadow-md backdrop-blur-sm">
                              {item.Available || 'Unavailable'}
                            </span>
                          </div>
                        )}
                        {/* Gradient overlay on hover */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/0 to-black/0 group-hover:from-black/5 group-hover:to-transparent transition-all duration-300"></div>
                      </div>

                      {/* Content */}
                      <div className="p-5">
                        <h3 className="font-semibold text-gray-900 mb-1.5 line-clamp-2 text-base leading-tight group-hover:text-sage-dark transition-colors">
                          {item.Product}
                        </h3>
                        <p className="text-sm text-gray-500 mb-3 font-medium">{item.Mfg}</p>
                        
                        <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-100">
                          <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">{item.Type}</span>
                          {item.FoundCost && (
                            <span className="text-lg font-bold text-gray-900">
                              ${String(item.FoundCost).replace(/^\$+/, '')}
                            </span>
                          )}
                        </div>
                        
                        <div className="space-y-1.5">
                          {item.Comparable && String(item.Comparable).trim() && (
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-gray-400">Comparable</span>
                              <span className="text-xs font-medium text-gray-600">
                                ${String(item.Comparable).replace(/^\$+/, '').trim()}
                              </span>
                            </div>
                          )}
                          {item.Savings && (
                            <div className="flex items-center justify-between pt-1">
                              <span className="text-xs font-semibold text-green-600 uppercase tracking-wide">Savings</span>
                              <span className="text-sm font-bold text-green-600">
                                ${String(item.Savings).replace(/^\$+/, '')}
                                {item.SavingsPercent && (
                                  <span className="ml-1 text-xs font-normal">({item.SavingsPercent})</span>
                                )}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                {filteredItems.map((item) => {
                  const available = (item.Available || '').toUpperCase();
                  const isAvailable = available === 'YES' || available === 'Y';

                  return (
                    <div
                      key={item.rowIndex}
                      className={`flex items-center gap-4 p-4 border-b border-gray-200 last:border-b-0 cursor-pointer hover:bg-gray-50 transition-colors ${
                        !isAvailable ? 'opacity-60' : ''
                      }`}
                      onClick={() => setSelectedItemDetail(item)}
                    >
                      {/* Image */}
                      <div className="flex-shrink-0 w-24 h-24 bg-gray-100 rounded overflow-hidden">
                        {item.Photo ? (
                          <img
                            src={convertDriveImageUrl(item.Photo)}
                            alt={item.Product}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const img = e.target as HTMLImageElement;
                              const parent = img.parentElement;
                              
                              // Check if placeholder already exists
                              if (parent?.querySelector('.image-placeholder')) {
                                img.style.display = 'none';
                                return;
                              }
                              
                              const originalUrl = item.Photo || '';
                              console.error('❌ Image failed:', item.Product, 'Failed URL:', img.src);
                              
                              // Try fallback formats
                              if (originalUrl.includes('drive.google.com')) {
                                const fileIdMatch = originalUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
                                if (fileIdMatch) {
                                  const fileId = fileIdMatch[1];
                                  
                                  // Try different formats via proxy
                                  if (img.src.includes('format=thumbnail') && !img.dataset.retried) {
                                    img.dataset.retried = 'true';
                                    console.log('🔄 Trying view format via proxy for:', item.Product);
                                    img.src = `/api/image-proxy?id=${fileId}&format=view`;
                                    return;
                                  } else if (img.src.includes('format=view') && !img.dataset.retried2) {
                                    img.dataset.retried2 = 'true';
                                    console.log('🔄 Trying download format via proxy for:', item.Product);
                                    img.src = `/api/image-proxy?id=${fileId}&format=download`;
                                    return;
                                  }
                                }
                              }
                              
                              // All attempts failed - show clean placeholder
                              img.style.display = 'none';
                              const placeholder = document.createElement('div');
                              placeholder.className = 'image-placeholder w-full h-full bg-gray-200 flex items-center justify-center';
                              placeholder.innerHTML = `
                                <svg class="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                              `;
                              if (parent) {
                                parent.appendChild(placeholder);
                              }
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-200">
                            <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 mb-1">{item.Product}</h3>
                            <p className="text-sm text-gray-600 mb-2">{item.Mfg}</p>
                            <div className="flex flex-wrap items-center gap-4 text-sm">
                              <span className="text-gray-500">
                                <span className="font-medium">Type:</span> {item.Type}
                              </span>
                              {item.Dims && (
                                <span className="text-gray-500">
                                  <span className="font-medium">Dims:</span> {item.Dims}
                                </span>
                              )}
                              {item.Material && (
                                <span className="text-gray-500">
                                  <span className="font-medium">Material:</span> {item.Material}
                                </span>
                              )}
                              {item.Condition && (
                                <span className="text-gray-500">
                                  <span className="font-medium">Condition:</span> {item.Condition}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex-shrink-0 text-right">
                            {item.Comparable && String(item.Comparable).trim() && (
                              <div className="text-sm text-gray-500 mb-1">
                                Comparable: ${String(item.Comparable).replace(/^\$+/, '').trim()}
                              </div>
                            )}
                            {item.FoundCost && (
                              <div className="text-lg font-semibold text-gray-900 mb-1">
                                ${String(item.FoundCost).replace(/^\$+/, '')}
                              </div>
                            )}
                            {item.Savings && (
                              <div className="text-sm text-green-600">
                                Save ${String(item.Savings).replace(/^\$+/, '')}
                                {item.SavingsPercent && ` (${item.SavingsPercent})`}
                              </div>
                            )}
                            {!isAvailable && (
                              <div className="mt-2">
                                <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                  {item.Available || 'Unavailable'}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {filteredItems.length === 0 && (
              <div className="text-center py-12 bg-white rounded-lg shadow-sm">
                <p className="text-gray-500">No items match your filters</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Item Detail Modal */}
      {selectedItemDetail && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedItemDetail(null)}
        >
          <div
            className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-2xl font-bold text-gray-900">{selectedItemDetail.Product}</h2>
                <button
                  onClick={() => setSelectedItemDetail(null)}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Image */}
                <div>
                  {selectedItemDetail.Photo ? (
                    <div className="mb-4 flex justify-center bg-gray-50 p-4 rounded-lg">
                      <img
                        src={convertDriveImageUrl(selectedItemDetail.Photo)}
                        alt={selectedItemDetail.Product}
                        className="max-w-full max-h-[500px] w-auto h-auto object-contain rounded-lg border border-gray-200 shadow-sm"
                        crossOrigin="anonymous"
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          const originalUrl = selectedItemDetail.Photo || '';
                          
                          // Try multiple fallback formats
                          if (originalUrl.includes('drive.google.com')) {
                            const fileIdMatch = originalUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
                            if (fileIdMatch) {
                              const fileId = fileIdMatch[1];
                              
                              // Try different formats via proxy
                              if (img.src.includes('format=thumbnail') && !img.dataset.retried) {
                                img.dataset.retried = 'true';
                                console.log('🔄 Trying view format via proxy for:', selectedItemDetail.Product);
                                img.src = `/api/image-proxy?id=${fileId}&format=view`;
                                return;
                              } else if (img.src.includes('format=view') && !img.dataset.retried2) {
                                img.dataset.retried2 = 'true';
                                console.log('🔄 Trying download format via proxy for:', selectedItemDetail.Product);
                                img.src = `/api/image-proxy?id=${fileId}&format=download`;
                                return;
                              }
                            }
                          }
                          
                          // All attempts failed - show clean placeholder
                          img.style.display = 'none';
                          const placeholder = document.createElement('div');
                          placeholder.className = 'image-placeholder w-full min-h-[400px] bg-gray-200 rounded-lg flex flex-col items-center justify-center text-gray-400';
                          placeholder.innerHTML = `
                            <svg class="w-16 h-16 mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <p class="text-sm text-gray-400">Image unavailable</p>
                          `;
                          if (img.parentElement) {
                            img.parentElement.appendChild(placeholder);
                          }
                        }}
                        onLoad={() => {
                          console.log('Modal image loaded successfully:', selectedItemDetail.Product);
                        }}
                      />
                    </div>
                  ) : (
                    <div className="w-full min-h-[400px] bg-gray-200 rounded-lg flex items-center justify-center text-gray-400 mb-4 border border-gray-300">
                      <p className="text-sm">No image available</p>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-gray-500">Manufacturer</p>
                      <p className="text-gray-900">{selectedItemDetail.Mfg || '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-500">Type</p>
                      <p className="text-gray-900">{selectedItemDetail.Type || '-'}</p>
                    </div>
                    {selectedItemDetail.Dims && (
                      <div>
                        <p className="text-sm font-medium text-gray-500">Dimensions</p>
                        <p className="text-gray-900">{selectedItemDetail.Dims}</p>
                      </div>
                    )}
                    {selectedItemDetail.Material && (
                      <div>
                        <p className="text-sm font-medium text-gray-500">Material</p>
                        <p className="text-gray-900">{selectedItemDetail.Material}</p>
                      </div>
                    )}
                    {selectedItemDetail.Condition && (
                      <div>
                        <p className="text-sm font-medium text-gray-500">Condition</p>
                        <p className="text-gray-900">{selectedItemDetail.Condition}</p>
                      </div>
                    )}
                    {selectedItemDetail.Location && (
                      <div>
                        <p className="text-sm font-medium text-gray-500">Location</p>
                        <p className="text-gray-900">{selectedItemDetail.Location}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium text-gray-500">Available</p>
                      <p className="text-gray-900">{selectedItemDetail.Available || 'No'}</p>
                    </div>
                    {selectedItemDetail.FoundCost && (
                      <div>
                        <p className="text-sm font-medium text-gray-500">Found Cost</p>
                        <p className="text-lg font-semibold text-gray-900">
                          ${String(selectedItemDetail.FoundCost).replace(/^\$+/, '')}
                        </p>
                      </div>
                    )}
                    {selectedItemDetail.Comparable && String(selectedItemDetail.Comparable).trim() && (
                      <div>
                        <p className="text-sm font-medium text-gray-500">Comparable</p>
                        <p className="text-gray-900">{String(selectedItemDetail.Comparable).trim()}</p>
                      </div>
                    )}
                    {selectedItemDetail.Savings && (
                      <div>
                        <p className="text-sm font-medium text-gray-500">Savings</p>
                        <p className="text-green-600 font-semibold">
                          ${String(selectedItemDetail.Savings).replace(/^\$+/, '')}
                          {selectedItemDetail.SavingsPercent && ` (${selectedItemDetail.SavingsPercent})`}
                        </p>
                      </div>
                    )}
                    {selectedItemDetail.Notes && (
                      <div>
                        <p className="text-sm font-medium text-gray-500">Notes</p>
                        <p className="text-gray-900 whitespace-pre-wrap">{selectedItemDetail.Notes}</p>
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex gap-4">
                    {selectedItemDetail.SellerLink && (
                      <a
                        href={selectedItemDetail.SellerLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-white border border-border text-foreground rounded-sm hover:bg-sage-light/20 transition-all font-medium"
                      >
                        View Seller Link
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Message */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 mt-12">
        <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
          <p className="text-sm text-gray-600 font-body leading-relaxed">
            This is just a snapshot of what&apos;s currently available. I also source beyond this list—reach out to chat about your space, needs, and budget.
          </p>
        </div>
      </div>

    </div>
  );
}

