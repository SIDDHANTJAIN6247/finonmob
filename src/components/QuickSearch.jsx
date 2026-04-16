import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../hooks/useApp';

export function QuickSearch() {
  const { regs, setSelectedReg, setCurrentView } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const q = query.toLowerCase();
    const filtered = regs.filter(r => 
      r.custName?.toLowerCase().includes(q) ||
      r.custPhone?.includes(q) ||
      r.regNo?.toLowerCase().includes(q)
    );
    setResults(filtered);
    setActiveIdx(0);
  }, [query, regs]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      handleSelect(results[activeIdx]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeSearch();
    }
  };

  const handleSelect = (reg) => {
    setSelectedReg(reg);
    setCurrentView('detail');
    closeSearch();
  };

  const closeSearch = () => {
    const overlay = document.getElementById('qs-overlay');
    if (overlay) overlay.remove();
  };

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div 
      id="qs-overlay" 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '100px',
        zIndex: 9999,
      }}
      onClick={(e) => {
        if (e.target.id === 'qs-overlay') closeSearch();
      }}
    >
      <div style={{
        width: '90%',
        maxWidth: '500px',
        background: 'var(--white)',
        borderRadius: '12px',
        boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
        overflow: 'hidden',
      }}>
        {/* Search Input */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
          <input
            ref={inputRef}
            type="text"
            placeholder="Search by name, phone, or registration..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: 'none',
              fontSize: '14px',
              fontFamily: 'DM Sans, sans-serif',
              outline: 'none',
            }}
          />
        </div>

        {/* Results */}
        <div style={{
          maxHeight: '400px',
          overflowY: 'auto',
        }}>
          {results.length === 0 ? (
            <div style={{
              padding: '32px 16px',
              textAlign: 'center',
              color: 'var(--gray)',
              fontSize: '14px',
            }}>
              {query ? 'No loans found' : 'Start typing to search...'}
            </div>
          ) : (
            results.map((r, i) => (
              <div
                key={i}
                onClick={() => handleSelect(r)}
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid var(--border)',
                  background: i === activeIdx ? 'var(--light)' : 'transparent',
                  cursor: 'pointer',
                  transition: 'background 150ms',
                }}
              >
                <div style={{ fontWeight: '600', color: 'var(--navy)' }}>
                  {r.custName}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '4px' }}>
                  {r.regNo} • {r.custPhone}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '8px 12px',
          background: 'var(--light)',
          fontSize: '11px',
          color: 'var(--gray)',
          textAlign: 'center',
        }}>
          ↑↓ Navigate • ↵ Select • Esc Close
        </div>
      </div>
    </div>
  );
}
