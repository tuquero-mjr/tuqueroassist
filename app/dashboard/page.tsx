'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { InventoryItem } from '@/lib/sheets';
import { convertDriveImageUrl } from '@/lib/imageUtils';

export default function Dashboard() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  
  // Filters
  const [filterAvailable, setFilterAvailable] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');

  // Initial fetch
  useEffect(() => {
    fetchItems();
  }, []);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (!refreshing && !loading) {
        refreshItems();
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshing, loading]);

  useEffect(() => {
    applyFilters();
  }, [items, filterAvailable, filterType]);

  async function fetchItems(showLoading = true) {
    if (showLoading) {
      setLoading(true);
    }
    try {
      const response = await fetch('/api/items');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to fetch items: ${response.status}`);
      }
      const data = await response.json();
      // Ensure data is an array
      if (Array.isArray(data)) {
        setItems(data);
        setError(null);
        setLastRefresh(new Date());
      } else {
        throw new Error('Invalid data format received from server');
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching items:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch items');
      setItems([]); // Set to empty array on error
      setLoading(false);
    }
  }

  async function refreshItems() {
    setRefreshing(true);
    try {
      const response = await fetch('/api/items');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to fetch items: ${response.status}`);
      }
      const data = await response.json();
      if (Array.isArray(data)) {
        setItems(data);
        setError(null);
        setLastRefresh(new Date());
      }
    } catch (error) {
      console.error('Error refreshing items:', error);
      // Don't show error on auto-refresh, just log it
    } finally {
      setRefreshing(false);
    }
  }

  function applyFilters() {
    let filtered = [...items];

    // Available filter
    if (filterAvailable !== 'all') {
      filtered = filtered.filter((item) => {
        const available = (item.Available || '').toUpperCase();
        if (filterAvailable === 'Y') {
          // Match "Yes", "Y", or any value that indicates available
          return available === 'Y' || available === 'YES' || (available !== 'NO' && available !== 'SOLD' && available !== 'N');
        } else if (filterAvailable === 'N') {
          // Match "No", "N", or "SOLD"
          return available === 'N' || available === 'NO' || available === 'SOLD';
        }
        return item.Available === filterAvailable;
      });
    }

    // Type filter
    if (filterType !== 'all') {
      filtered = filtered.filter((item) => item.Type === filterType);
    }

    // Sort so that "Sold" items appear at the bottom
    filtered.sort((a, b) => {
      const aAvailable = (a.Available || '').toUpperCase();
      const bAvailable = (b.Available || '').toUpperCase();
      const aIsSold = aAvailable === 'SOLD';
      const bIsSold = bAvailable === 'SOLD';
      
      // If one is sold and the other isn't, sold goes to bottom
      if (aIsSold && !bIsSold) return 1;
      if (!aIsSold && bIsSold) return -1;
      
      // Otherwise maintain original order
      return 0;
    });

    setFilteredItems(filtered);
  }

  // Only calculate unique values if items is an array
  const uniqueTypes = Array.isArray(items) 
    ? Array.from(new Set(items.map((item) => item.Type).filter(Boolean)))
    : [];

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-lg text-muted font-body">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-sm border border-border p-6">
          <h2 className="text-xl font-bold text-red-600 mb-4">Error Loading Items</h2>
          <p className="text-gray-700 mb-4">{error}</p>
          <div className="space-y-2 text-sm text-gray-600">
            <p><strong>Common issues:</strong></p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>OAuth not authorized - visit <Link href="/auth" className="text-blue-600 underline">/auth</Link> to authorize</li>
              <li>Missing refresh token in .env.local</li>
              <li>Incorrect GOOGLE_SHEET_ID</li>
              <li>Sheet not shared with your Google account</li>
            </ul>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => {
                setError(null);
                setLoading(true);
                fetchItems();
              }}
              className="px-4 py-2 bg-sage text-white rounded-sm hover:bg-sage-dark transition-all font-medium"
            >
              Try Again
            </button>
            <Link
              href="/auth"
              className="px-4 py-2 bg-sage text-white rounded-sm hover:bg-sage-dark transition-all font-medium text-center"
            >
              Authorize App
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-3xl md:text-4xl font-display font-semibold text-foreground mb-2">
              Inventory Dashboard
            </h1>
            <p className="text-muted font-body">Manage and track your inventory</p>
            {lastRefresh && (
              <p className="text-xs text-gray-500 mt-1">
                Last updated: {lastRefresh.toLocaleTimeString()}
                {refreshing && ' • Refreshing...'}
              </p>
            )}
          </div>
          <button
            onClick={() => refreshItems()}
            disabled={refreshing}
              className="px-4 py-2 bg-sage text-white rounded-sm hover:bg-sage-dark disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium transition-all"
            title="Refresh data from Google Sheet"
          >
            <svg
              className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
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
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-sm border border-border p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Available Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Available
              </label>
              <select
                value={filterAvailable}
                onChange={(e) => setFilterAvailable(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-sm focus:outline-none focus:ring-1 focus:ring-foreground font-body"
              >
                <option value="all">All</option>
                <option value="Y">Yes</option>
                <option value="N">No</option>
              </select>
            </div>

            {/* Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type
              </label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-sm focus:outline-none focus:ring-1 focus:ring-foreground font-body"
              >
                <option value="all">All</option>
                {uniqueTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results count */}
        <div className="mb-4 text-sm text-gray-600">
          Showing {filteredItems.length} of {items.length} items
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Photo
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mfg
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Available
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Approved
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Found Cost
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Comparable
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Savings
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Savings %
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredItems.map((item, index) => (
                  <tr
                    key={index}
                    onClick={() => setSelectedItem(item)}
                    className="hover:bg-gray-50 cursor-pointer"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      {(() => {
                        // Get first photo URL if multiple exist (comma or newline separated)
                        const photoUrl = item.Photo 
                          ? item.Photo.split(/[,\n]/)[0].trim() 
                          : '';
                        
                        return photoUrl ? (
                          <div className="relative h-16 w-16">
                            <img
                              src={convertDriveImageUrl(photoUrl)}
                              alt={item.Product}
                              className="h-16 w-16 object-cover rounded border border-gray-200"
                              loading="lazy"
                              onError={(e) => {
                                const img = e.target as HTMLImageElement;
                                const parent = img.parentElement;
                                
                                // Check if placeholder already exists to prevent duplicates
                                if (parent?.querySelector('.error-placeholder')) {
                                  img.style.display = 'none';
                                  return;
                                }
                                
                                const originalUrl = photoUrl;
                                
                                // Try different formats via proxy
                                if (originalUrl.includes('drive.google.com') && !img.dataset.retried) {
                                  const fileIdMatch = originalUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
                                  if (fileIdMatch) {
                                    const fileId = fileIdMatch[1];
                                    if (img.src.includes('format=thumbnail')) {
                                      img.dataset.retried = 'true';
                                      img.src = `/api/image-proxy?id=${fileId}&format=view`;
                                      return;
                                    } else if (img.src.includes('format=view') && !img.dataset.retried2) {
                                      img.dataset.retried2 = 'true';
                                      img.src = `/api/image-proxy?id=${fileId}&format=download`;
                                      return;
                                    }
                                  }
                                }
                                
                                // If all attempts fail, show clean placeholder
                                img.style.display = 'none';
                                const placeholder = document.createElement('div');
                                placeholder.className = 'error-placeholder h-16 w-16 bg-gray-200 rounded flex items-center justify-center';
                                placeholder.innerHTML = `
                                  <svg class="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                  </svg>
                                `;
                                placeholder.title = 'Image unavailable';
                                placeholder.textContent = 'Error';
                                if (parent) {
                                  parent.appendChild(placeholder);
                                }
                              }}
                            />
                          </div>
                        ) : (
                          <div className="h-16 w-16 bg-gray-200 rounded flex items-center justify-center text-gray-400 text-xs">
                            No Image
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">{item.Product}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{item.Mfg}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{item.Type}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          (() => {
                            const available = (item.Available || '').toUpperCase();
                            if (available === 'YES' || available === 'Y') {
                              return 'bg-green-100 text-green-800';
                            } else if (available === 'SOLD') {
                              return 'bg-orange-100 text-orange-800';
                            } else {
                              return 'bg-red-100 text-red-800';
                            }
                          })()
                        }`}
                      >
                        {item.Available || 'No'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          item.Approved === 'Y'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {item.Approved === 'Y' ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {item.FoundCost ? `$${String(item.FoundCost).replace(/^\$+/, '')}` : '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {item.Comparable || '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {item.Savings ? `$${String(item.Savings).replace(/^\$+/, '')}` : '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {item.SavingsPercent || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Item Card Modal */}
        {selectedItem && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedItem(null)}
          >
            <div
              className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <h2 className="text-2xl font-bold text-gray-900">{selectedItem.Product}</h2>
                  <button
                    onClick={() => setSelectedItem(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    ✕
                  </button>
                </div>

                <div className="mb-4">
                  {/* Display Image - Full Size */}
                  {selectedItem.Photo ? (
                    <div className="mb-4 flex justify-center bg-gray-50 p-4 rounded-lg">
                      <img
                        key={selectedItem.Photo} // Force re-render when photo changes
                        src={convertDriveImageUrl(selectedItem.Photo)}
                        alt={selectedItem.Product}
                        className="max-w-full max-h-[600px] w-auto h-auto object-contain rounded-lg border border-gray-200 shadow-sm"
                        onLoad={() => {
                          console.log('Image loaded successfully:', selectedItem.Photo);
                        }}
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          const originalUrl = selectedItem.Photo || '';
                          
                          // Check if placeholder already exists to prevent duplicates
                          if (img.parentElement?.querySelector('.error-placeholder')) {
                            img.style.display = 'none';
                            return;
                          }
                          
                          // Try alternative formats for Google Drive
                          if (originalUrl.includes('drive.google.com')) {
                            const fileIdMatch = originalUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
                            if (fileIdMatch) {
                              const fileId = fileIdMatch[1];
                              
                              // Try different formats via proxy
                              if (img.src.includes('format=thumbnail') && !img.dataset.retried) {
                                img.dataset.retried = 'true';
                                img.src = `/api/image-proxy?id=${fileId}&format=view`;
                                return;
                              } else if (img.src.includes('format=view') && !img.dataset.retried2) {
                                img.dataset.retried2 = 'true';
                                img.src = `/api/image-proxy?id=${fileId}&format=download`;
                                return;
                              }
                            }
                          }
                          
                          // If all attempts fail, show clean placeholder
                          img.style.display = 'none';
                          const placeholder = document.createElement('div');
                          placeholder.className = 'error-placeholder w-full min-h-[400px] bg-gray-200 rounded-lg flex flex-col items-center justify-center text-gray-400';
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
                      />
                    </div>
                  ) : (
                    <div className="w-full min-h-[400px] bg-gray-200 rounded-lg flex items-center justify-center text-gray-400 mb-4 border border-gray-300">
                      <p className="text-sm">No image available</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Manufacturer</p>
                    <p className="text-gray-900">{selectedItem.Mfg || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Type</p>
                    <p className="text-gray-900">{selectedItem.Type || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Dimensions</p>
                    <p className="text-gray-900">{selectedItem.Dims || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Material</p>
                    <p className="text-gray-900">{selectedItem.Material || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Condition</p>
                    <p className="text-gray-900">{selectedItem.Condition || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Location</p>
                    <p className="text-gray-900">{selectedItem.Location || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Found Cost</p>
                    <p className="text-gray-900">
                      {selectedItem.FoundCost ? `$${String(selectedItem.FoundCost).replace(/^\$+/, '')}` : '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Savings</p>
                    <p className="text-gray-900">
                      {selectedItem.Savings ? `$${String(selectedItem.Savings).replace(/^\$+/, '')}` : '-'}
                      {selectedItem.SavingsPercent && ` (${selectedItem.SavingsPercent})`}
                    </p>
                  </div>
                </div>

                {selectedItem.Comparable && (
                  <div className="mb-4">
                    <p className="text-sm font-medium text-gray-500">Comparable</p>
                    <p className="text-gray-900">{selectedItem.Comparable}</p>
                  </div>
                )}

                {selectedItem.Notes && (
                  <div className="mb-4">
                    <p className="text-sm font-medium text-gray-500">Notes</p>
                    <p className="text-gray-900">{selectedItem.Notes}</p>
                  </div>
                )}

                <div className="flex gap-4">
                  {selectedItem.SellerLink && (
                    <a
                      href={selectedItem.SellerLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                    >
                      View Seller Link
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

