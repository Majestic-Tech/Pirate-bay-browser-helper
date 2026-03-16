import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { Search, Download, Folder, Play, Link, HardDrive, Wifi, ShieldAlert, Cpu } from 'lucide-react';

interface Torrent {
  id: string;
  name: string;
  size: string;
  seeders: number;
  leechers: number;
  uploadDate: string;
  uploader: string;
  magnet: string;
  health: 'good' | 'average' | 'poor';
}

// Removed Static Mock Results to make way for Dynamic API.

declare global {
  interface Window {
    WebTorrent: any;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'search' | 'downloads' | 'library'>('search');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<Torrent[]>([]);
  const [selectedTorrent, setSelectedTorrent] = useState<Torrent | null>(null);

  // WebTorrent State
  const [wtClient, setWtClient] = useState<any>(null);
  const [activeDownloads, setActiveDownloads] = useState<any[]>([]);
  const [activeStream, setActiveStream] = useState<any>(null);

  useEffect(() => {
    // Initialize WebTorrent Client on mount
    if (window.WebTorrent && !wtClient) {
      const client = new window.WebTorrent();
      setWtClient(client);

      const interval = setInterval(() => {
        if (client.torrents.length > 0) {
          setActiveDownloads([...client.torrents]);
        }
      }, 1000);

      return () => {
        clearInterval(interval);
        client.destroy();
      };
    }
  }, []);

  // Handle attaching stream to DOM when switching tabs
  useEffect(() => {
    if (activeTab === 'library' && activeStream) {
      const container = document.getElementById('video-container');
      if (container && container.childNodes.length === 0) {
        // Append the video element natively from WebTorrent
        activeStream.appendTo(container, { autoplay: true });
      }
    }
  }, [activeTab, activeStream]);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    setIsSearching(true);
    setResults([]);

    try {
      // 10.0.2.2 is the Android emulator's way of hitting the host machine's localhost
      // In production, this would be your true API server IP/Domain
      const res = await fetch(`http://10.0.2.2:3001/api/search/${encodeURIComponent(searchTerm)}`);

      // Fallback to standard localhost if not on Android emulator
      if (!res.ok && window.location.hostname === 'localhost') {
        const localRes = await fetch(`http://localhost:3001/api/search/${encodeURIComponent(searchTerm)}`);
        const localData = await localRes.json();
        if (localData.success) {
          setResults(localData.data);
        }
      } else {
        const data = await res.json();
        if (data.success) {
          setResults(data.data);
        }
      }
    } catch (err) {
      console.error("Fetch Proxy failed:", err);
      // Last resort fallback if no server is running so UI doesn't crash
      setResults([
        { id: 'fall', name: `API Offline: Searching for ${searchTerm} failed. Run backend/server.cjs`, size: '0 MB', seeders: 0, leechers: 0, uploadDate: 'Now', uploader: 'System', magnet: '', health: 'poor' }
      ]);
    }

    setIsSearching(false);
  };

  const handleMagnetCopy = () => {
    // In Capacitor, we would use the Clipboard plugin here
    alert('Magnet link copied to Clipboard!');
    setSelectedTorrent(null);
  };

  const handleDownload = () => {
    if (!wtClient || !selectedTorrent) return;

    // Check if already downloading
    if (wtClient.get(selectedTorrent.magnet)) {
      alert("Already downloading this torrent.");
      setSelectedTorrent(null);
      return;
    }

    wtClient.add(selectedTorrent.magnet, (torrent: any) => {
      console.log('Client is downloading:', torrent.infoHash);
      setActiveDownloads([...wtClient.torrents]);
      setActiveTab('downloads');
    });

    setSelectedTorrent(null);
  };

  const handleStream = () => {
    if (!wtClient || !selectedTorrent) return;

    const existing = wtClient.get(selectedTorrent.magnet);
    if (existing) {
      const largestFile = existing.files.reduce((a: any, b: any) => (a.length > b.length ? a : b));
      setActiveStream(largestFile);
      setActiveTab('library');
      setSelectedTorrent(null);
      return;
    }

    wtClient.add(selectedTorrent.magnet, (torrent: any) => {
      console.log('Client is starting stream:', torrent.infoHash);
      setActiveDownloads([...wtClient.torrents]);

      // Auto-select the largest file (presumably the movie file)
      const largestFile = torrent.files.reduce((a: any, b: any) => (a.length > b.length ? a : b));
      setActiveStream(largestFile);
      setActiveTab('library');
    });

    setSelectedTorrent(null);
  };

  const renderTabContent = () => {
    if (activeTab === 'downloads') {
      if (activeDownloads.length === 0) {
        return (
          <div className="loader-container">
            <Download size={48} opacity={0.3} style={{ marginBottom: 20 }} />
            <p>No active downloads.</p>
          </div>
        );
      }

      return (
        <div className="downloads-list" style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
          {activeDownloads.map((t) => (
            <div key={t.infoHash} className="torrent-card">
              <div className="card-header">
                <span className="torrent-title">{t.name || "Retrieving metadata..."}</span>
              </div>
              <div style={{ marginTop: 10 }}>
                <div style={{ background: 'rgba(255,255,255,0.1)', height: 6, borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ background: 'var(--accent-blue)', height: '100%', width: `${t.progress * 100}%` }}></div>
                </div>
                <div className="card-stats" style={{ marginTop: 8, justifyContent: 'space-between' }}>
                  <span>{(t.progress * 100).toFixed(1)}%</span>
                  <span>{(t.downloadSpeed / 1024 / 1024).toFixed(2)} MB/s</span>
                  <span>{t.numPeers} Peers</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (activeTab === 'library') {
      if (!activeStream) {
        return (
          <div className="loader-container">
            <Folder size={48} opacity={0.3} style={{ marginBottom: 20 }} />
            <p>Library is empty.</p>
            <p style={{ fontSize: 12, opacity: 0.5, marginTop: 10 }}>Stream a media torrent to playback here.</p>
          </div>
        );
      }

      return (
        <div className="library-player-view">
          <h2 style={{ fontSize: 16, marginBottom: 15, color: 'var(--accent-blue)', wordBreak: 'break-all' }}>{activeStream.name}</h2>

          <div
            id="video-container"
            style={{
              width: '100%',
              background: '#000',
              borderRadius: 12,
              overflow: 'hidden',
              minHeight: 220,
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
            }}
          ></div>

          <div className="stream-stats" style={{ marginTop: 20, padding: 15, background: 'rgba(255,255,255,0.05)', borderRadius: 12 }}>
            <h3 style={{ fontSize: 14, marginBottom: 10 }}>Stream Stats</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-secondary)' }}>
              <span>File Size: {(activeStream.length / 1024 / 1024 / 1024).toFixed(2)} GB</span>
              <span style={{ color: 'var(--accent-green)' }}>Live P2P Connection</span>
            </div>
            <button
              className="btn btn-danger"
              style={{ width: '100%', marginTop: 20, padding: 12, fontSize: 14 }}
              onClick={() => {
                document.getElementById('video-container')!.innerHTML = '';
                setActiveStream(null);
              }}
            >
              Close Stream
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="search-results">
        {isSearching && (
          <div className="loader-container" style={{ marginTop: '50px' }}>
            <Cpu size={32} opacity={0.5} className="spin-animation" style={{ marginBottom: 10 }} />
            <p>Scanning indexers...</p>
          </div>
        )}

        {!isSearching && results.length > 0 && results.map(t => (
          <div key={t.id} className="torrent-card" onClick={() => setSelectedTorrent(t)}>
            <div className="card-header">
              <span className="torrent-title">{t.name}</span>
            </div>

            <div className="card-stats">
              <span className="torrent-size"><HardDrive size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />{t.size}</span>
              <span className="stat-item seeders"><Wifi size={12} /> {t.seeders}</span>
              <span className="stat-item leechers"><Download size={12} /> {t.leechers}</span>
            </div>

            <div className="card-stats" style={{ fontSize: 11, marginTop: -5 }}>
              <span>{t.uploadDate}</span>
              <span>•</span>
              <span style={{ color: t.health === 'poor' ? 'var(--accent-red)' : 'inherit' }}>
                {t.health === 'poor' && <ShieldAlert size={10} style={{ marginRight: 2, verticalAlign: 'middle' }} />}
                {t.uploader}
              </span>
            </div>
          </div>
        ))}

        {!isSearching && results.length === 0 && (
          <div className="loader-container" style={{ marginTop: '50px' }}>
            <Search size={48} opacity={0.2} style={{ marginBottom: 20 }} />
            <p style={{ textAlign: 'center', maxWidth: 250, opacity: 0.8 }}>Search millions of P2P swarms and stream instantly.</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <header className="app-header">
        <h1 className="app-title">Omni<span style={{ color: '#fff' }}>Search</span></h1>

        {activeTab === 'search' && (
          <form className="search-container" onSubmit={handleSearch}>
            <Search size={20} color="var(--text-secondary)" />
            <input
              type="text"
              className="search-input"
              placeholder="Search movies, games, software..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </form>
        )}
      </header>

      <main className="app-main">
        {renderTabContent()}
      </main>

      {/* Action Sheet */}
      {selectedTorrent && (
        <div className="action-sheet-overlay" onClick={() => setSelectedTorrent(null)}>
          <div className="action-sheet" onClick={e => e.stopPropagation()}>
            <h3 className="sheet-title">{selectedTorrent.name}</h3>

            <div className="sheet-actions">
              <button className="btn btn-primary" onClick={handleDownload}>
                <Download size={20} /> Download to Device
              </button>
              <button className="btn btn-secondary" onClick={handleStream}>
                <Play size={20} /> Stream Live
              </button>
              <button className="btn btn-secondary" onClick={handleMagnetCopy}>
                <Link size={20} /> Copy Magnet URI
              </button>
              <button className="btn btn-danger" onClick={() => setSelectedTorrent(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <button
          className={`nav-item ${activeTab === 'search' ? 'active' : ''}`}
          onClick={() => setActiveTab('search')}
        >
          <Search size={24} />
          <span className="nav-label">Search</span>
        </button>
        <button
          className={`nav-item ${activeTab === 'downloads' ? 'active' : ''}`}
          onClick={() => setActiveTab('downloads')}
        >
          <Download size={24} />
          <span className="nav-label">Active</span>
        </button>
        <button
          className={`nav-item ${activeTab === 'library' ? 'active' : ''}`}
          onClick={() => setActiveTab('library')}
        >
          <Folder size={24} />
          <span className="nav-label">Library</span>
        </button>
      </nav>

      <style>{`
        .spin-animation {
          animation: spin 2s linear infinite;
        }
        @keyframes spin {
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}
