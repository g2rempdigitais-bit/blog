import React from 'react';
import { collection, query, where, orderBy, onSnapshot, getCountFromServer, limit, startAfter } from 'firebase/firestore';
import { db } from '../firebase';
import { Post, OperationType } from '../types';
import { handleFirestoreError } from '../utils';
import PostCard from '../components/PostCard';
import { Search, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Helmet } from 'react-helmet-async';

export default function Home() {
  const [posts, setPosts] = React.useState<Post[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState('');
  
  // Pagination State
  const [currentPage, setCurrentPage] = React.useState(1);
  const [totalCount, setTotalCount] = React.useState(0);
  const [pageDocs, setPageDocs] = React.useState<any[]>([]); // To store first doc of each page
  const [lastDoc, setLastDoc] = React.useState<any>(null);
  const postsPerPage = 6;

  React.useEffect(() => {
    const fetchTotalCount = async () => {
      try {
        const q = query(
          collection(db, 'posts'),
          where('published', '==', true)
        );
        const snapshot = await getCountFromServer(q);
        setTotalCount(snapshot.data().count);
      } catch (error) {
        console.error("Error fetching count:", error);
      }
    };
    fetchTotalCount();
  }, []);

  React.useEffect(() => {
    setLoading(true);
    
    let q = query(
      collection(db, 'posts'),
      where('published', '==', true),
      orderBy('createdAt', 'desc'),
      limit(postsPerPage)
    );

    if (currentPage > 1 && pageDocs[currentPage - 2]) {
      q = query(
        collection(db, 'posts'),
        where('published', '==', true),
        orderBy('createdAt', 'desc'),
        startAfter(pageDocs[currentPage - 2]),
        limit(postsPerPage)
      );
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Post[];
      
      setPosts(postsData);
      
      // Update pageDocs history if we don't have it for the next page
      if (snapshot.docs.length > 0) {
        const newPageDocs = [...pageDocs];
        newPageDocs[currentPage - 1] = snapshot.docs[snapshot.docs.length - 1];
        setPageDocs(newPageDocs);
      }
      
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'posts');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentPage]);

  const handleNextPage = () => {
    if (currentPage < Math.ceil(totalCount / postsPerPage)) {
      setCurrentPage(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(prev => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const filteredPosts = posts.filter(post =>
    post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    post.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <Helmet>
        <title>Blog Karinne Bruno | Psicologia e Bem-estar</title>
        <meta name="description" content="Reflexões sobre relacionamentos, saúde mental e o fortalecimento do vínculo afetivo por Karinne Bruno, Psicóloga Clínica." />
        <meta name="keywords" content="psicologia, saúde mental, relacionamentos, terapia, bem-estar, Karinne Bruno" />
        
        {/* Open Graph / Facebook */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content={window.location.href} />
        <meta property="og:title" content="Blog Karinne Bruno | Psicologia e Bem-estar" />
        <meta property="og:description" content="Reflexões sobre relacionamentos, saúde mental e o fortalecimento do vínculo afetivo." />
        <meta property="og:image" content="https://picsum.photos/seed/psychology/1200/630" />

        {/* Twitter */}
        <meta property="twitter:card" content="summary_large_image" />
        <meta property="twitter:url" content={window.location.href} />
        <meta property="twitter:title" content="Blog Karinne Bruno | Psicologia e Bem-estar" />
        <meta property="twitter:description" content="Reflexões sobre relacionamentos, saúde mental e o fortalecimento do vínculo afetivo." />
        <meta property="twitter:image" content="https://picsum.photos/seed/psychology/1200/630" />
      </Helmet>

      <div className="text-center mb-16">
        <h1 className="text-5xl md:text-6xl font-serif text-brand-primary mb-6">Blog Karinne Bruno</h1>
        <p className="text-brand-ink/60 max-w-2xl mx-auto text-lg leading-relaxed">
          Reflexões sobre relacionamentos, saúde mental e o fortalecimento do vínculo afetivo.
        </p>
      </div>

      <div className="max-w-xl mx-auto mb-16 relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-ink/30" size={20} />
        <input
          type="text"
          placeholder="Pesquisar artigos..."
          className="w-full pl-12 pr-4 py-4 bg-white border border-brand-primary/10 rounded-full focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all shadow-sm"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-brand-primary" size={40} />
        </div>
      ) : filteredPosts.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
            {filteredPosts.map(post => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>

          {/* Pagination Controls */}
          {totalCount > postsPerPage && !searchTerm && (
            <div className="flex flex-col items-center space-y-4">
              <div className="flex items-center space-x-4">
                <button
                  onClick={handlePrevPage}
                  disabled={currentPage === 1}
                  className="p-3 rounded-full bg-white border border-brand-primary/10 text-brand-ink/60 hover:text-brand-primary hover:border-brand-primary/30 disabled:opacity-30 disabled:hover:text-brand-ink/60 disabled:hover:border-brand-primary/10 transition-all shadow-sm group"
                  aria-label="Página Anterior"
                >
                  <ChevronLeft size={24} className="group-hover:-translate-x-0.5 transition-transform" />
                </button>
                
                <div className="flex items-center space-x-2">
                  {Array.from({ length: Math.ceil(totalCount / postsPerPage) }).map((_, i) => {
                    const pageNum = i + 1;
                    // Show only a few page numbers if there are many
                    if (
                      pageNum === 1 || 
                      pageNum === Math.ceil(totalCount / postsPerPage) || 
                      (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                    ) {
                      return (
                        <button
                          key={i}
                          onClick={() => {
                            setCurrentPage(pageNum);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`w-10 h-10 rounded-full text-sm font-bold transition-all ${
                            currentPage === pageNum
                              ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20 scale-110'
                              : 'bg-white text-brand-ink/40 hover:bg-brand-primary/5 hover:text-brand-primary border border-brand-primary/5'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                    if (pageNum === currentPage - 2 || pageNum === currentPage + 2) {
                      return <span key={i} className="text-brand-ink/20">...</span>;
                    }
                    return null;
                  })}
                </div>

                <button
                  onClick={handleNextPage}
                  disabled={currentPage >= Math.ceil(totalCount / postsPerPage)}
                  className="p-3 rounded-full bg-white border border-brand-primary/10 text-brand-ink/60 hover:text-brand-primary hover:border-brand-primary/30 disabled:opacity-30 disabled:hover:text-brand-ink/60 disabled:hover:border-brand-primary/10 transition-all shadow-sm group"
                  aria-label="Próxima Página"
                >
                  <ChevronRight size={24} className="group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
              
              <p className="text-xs text-brand-ink/40 font-medium uppercase tracking-widest">
                Página {currentPage} de {Math.ceil(totalCount / postsPerPage)}
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-20">
          <p className="text-brand-ink/40 font-serif text-xl">Nenhum artigo encontrado.</p>
        </div>
      )}
    </div>
  );
}
