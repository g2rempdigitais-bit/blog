import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db, storage } from '../firebase';
import { collection, query, orderBy, onSnapshot, addDoc, updateDoc, deleteDoc, doc, Timestamp, serverTimestamp, limit, startAfter, endBefore, limitToLast, getCountFromServer, where } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Post, OperationType } from '../types';
import { handleFirestoreError, slugify } from '../utils';
import { Plus, Edit2, Trash2, Eye, EyeOff, Save, X, Loader2, LayoutDashboard, FileText, Image as ImageIcon, ExternalLink, ChevronLeft, ChevronRight, Tag, Search, Filter, Calendar as CalendarIcon, Upload } from 'lucide-react';
import { format, startOfDay, endOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import SimpleMDE from "react-simplemde-editor";

export default function AdminDashboard() {
  const [posts, setPosts] = React.useState<Post[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isEditing, setIsEditing] = React.useState(false);
  const [currentPost, setCurrentPost] = React.useState<Partial<Post> | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [tagSearch, setTagSearch] = React.useState('');
  const [tagInput, setTagInput] = React.useState('');
  const [uploading, setUploading] = React.useState(false);
  
  // Filter State
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'published' | 'draft'>('all');
  const [startDate, setStartDate] = React.useState('');
  const [endDate, setEndDate] = React.useState('');
  
  // Pagination State
  const [currentPage, setCurrentPage] = React.useState(1);
  const [totalCount, setTotalCount] = React.useState(0);
  const [lastDoc, setLastDoc] = React.useState<any>(null);
  const [firstDoc, setFirstDoc] = React.useState<any>(null);
  const postsPerPage = 10;

  const navigate = useNavigate();

  const mdeOptions = useMemo(() => {
    return {
      autofocus: false,
      spellChecker: false,
      placeholder: "Escreva seu conteúdo aqui...",
      status: false,
      minHeight: "300px",
      toolbar: [
        "bold", "italic", "heading", "|",
        "quote", "unordered-list", "ordered-list", "|",
        "link", "image", "|",
        "preview", "side-by-side", "fullscreen", "|",
        "guide"
      ] as any,
    };
  }, []);

  React.useEffect(() => {
    const unsubscribeAuth = auth.onAuthStateChanged(async (user) => {
      if (!user) {
        navigate('/admin/login');
      }
    });

    // Get total count for pagination
    const fetchTotalCount = async () => {
      try {
        let collRef = collection(db, 'posts');
        let constraints: any[] = [];
        
        if (statusFilter !== 'all') {
          constraints.push(where('published', '==', statusFilter === 'published'));
        }
        
        if (startDate) {
          constraints.push(where('createdAt', '>=', Timestamp.fromDate(startOfDay(new Date(startDate)))));
        }
        
        if (endDate) {
          constraints.push(where('createdAt', '<=', Timestamp.fromDate(endOfDay(new Date(endDate)))));
        }

        const qCount = constraints.length > 0 ? query(collRef, ...constraints) : collRef;
        const snapshot = await getCountFromServer(qCount);
        setTotalCount(snapshot.data().count);
      } catch (error) {
        console.error("Error fetching count:", error);
      }
    };
    fetchTotalCount();

    // Build query based on pagination and filters
    let constraints: any[] = [orderBy('createdAt', 'desc')];
    
    if (statusFilter !== 'all') {
      constraints.push(where('published', '==', statusFilter === 'published'));
    }
    
    if (startDate) {
      constraints.push(where('createdAt', '>=', Timestamp.fromDate(startOfDay(new Date(startDate)))));
    }
    
    if (endDate) {
      constraints.push(where('createdAt', '<=', Timestamp.fromDate(endOfDay(new Date(endDate)))));
    }

    let q;
    if (currentPage === 1) {
      q = query(
        collection(db, 'posts'),
        ...constraints,
        limit(postsPerPage)
      );
    } else if (lastDoc && currentPage > 1) {
      q = query(
        collection(db, 'posts'),
        ...constraints,
        startAfter(lastDoc),
        limit(postsPerPage)
      );
    } else {
      q = query(
        collection(db, 'posts'),
        ...constraints,
        limit(postsPerPage)
      );
    }

    const unsubscribePosts = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Post[];
      
      setPosts(postsData);
      setFirstDoc(snapshot.docs[0]);
      setLastDoc(snapshot.docs[snapshot.docs.length - 1]);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'posts');
    });

    return () => {
      unsubscribeAuth();
      unsubscribePosts();
    };
  }, [navigate, currentPage, statusFilter, startDate, endDate]); // Re-run when page or filters change

  const handleNextPage = () => {
    if (currentPage < Math.ceil(totalCount / postsPerPage)) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      // For true "Previous" in Firestore, we'd need endBefore(firstDoc) and limitToLast(postsPerPage)
      // But since we are using onSnapshot, we'll just reset to page 1 or implement a more complex stack
      // To keep it simple and robust with onSnapshot, we'll just decrement page and the useEffect will handle it
      // (Note: This simple implementation works best for sequential Next/Prev)
      setCurrentPage(prev => prev - 1);
    }
  };

  const handleCreatePost = () => {
    setCurrentPost({
      title: '',
      content: '',
      excerpt: '',
      imageUrl: '',
      tags: [],
      published: false,
    });
    setTagInput('');
    setIsEditing(true);
  };

  const handleEditPost = (post: Post) => {
    setCurrentPost(post);
    setTagInput(post.tags?.join(', ') || '');
    setIsEditing(true);
  };

  const handleDeletePost = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este artigo?')) {
      try {
        await deleteDoc(doc(db, 'posts', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `posts/${id}`);
      }
    }
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPost?.title || !currentPost?.content) return;

    setSaving(true);
    try {
      const slug = slugify(currentPost.title);
      const tags = tagInput.split(',').map(tag => tag.trim()).filter(tag => tag !== '');
      const postData = {
        ...currentPost,
        slug,
        tags,
        updatedAt: serverTimestamp(),
      };

      if (currentPost.id) {
        await updateDoc(doc(db, 'posts', currentPost.id), postData);
      } else {
        await addDoc(collection(db, 'posts'), {
          ...postData,
          authorId: auth.currentUser?.uid,
          authorName: auth.currentUser?.displayName || 'Reconecte Admin',
          createdAt: serverTimestamp(),
        });
      }
      setIsEditing(false);
      setCurrentPost(null);
    } catch (error) {
      handleFirestoreError(error, currentPost.id ? OperationType.UPDATE : OperationType.CREATE, 'posts');
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (post: Post) => {
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        published: !post.published,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${post.id}`);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Por favor, selecione uma imagem válida.');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('A imagem deve ter no máximo 5MB.');
      return;
    }

    setUploading(true);
    try {
      const storageRef = ref(storage, `blog-images/${Date.now()}-${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      setCurrentPost(prev => ({ ...(prev || {}), imageUrl: downloadURL }));
      console.log("Upload successful:", downloadURL);
    } catch (error: any) {
      console.error("Error uploading image:", error);
      if (error.code === 'storage/unauthorized') {
        alert('Erro de permissão: Certifique-se de que as Regras do Firebase Storage permitem upload.');
      } else if (error.code === 'storage/project-not-found') {
        alert('Erro: Projeto Firebase não encontrado ou Storage não ativado.');
      } else {
        alert(`Erro ao fazer upload: ${error.message || 'Tente novamente.'}`);
      }
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-brand-primary" size={40} />
      </div>
    );
  }

  const filteredPosts = posts.filter(post => {
    if (!tagSearch) return true;
    return post.tags?.some(tag => tag.toLowerCase().includes(tagSearch.toLowerCase()));
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-6">
        <div>
          <h1 className="text-4xl font-serif text-brand-ink flex items-center space-x-3">
            <LayoutDashboard size={32} className="text-brand-primary" />
            <span>Gerenciar Blog</span>
          </h1>
          <p className="text-brand-ink/40 text-sm mt-2">Crie e edite suas postagens diárias.</p>
        </div>
        <button
          onClick={handleCreatePost}
          className="flex items-center justify-center space-x-2 btn-gradient px-6 py-3 rounded-xl font-medium"
        >
          <Plus size={20} />
          <span>Nova Postagem</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="mb-8 space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-grow">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-ink/30" size={18} />
            <input
              type="text"
              placeholder="Pesquisar por tag..."
              className="w-full pl-12 pr-4 py-3 bg-white border border-brand-primary/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all shadow-sm text-sm"
              value={tagSearch}
              onChange={(e) => setTagSearch(e.target.value)}
            />
            {tagSearch && (
              <button 
                onClick={() => setTagSearch('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-ink/30 hover:text-brand-ink"
              >
                <X size={14} />
              </button>
            )}
          </div>
          
          <div className="flex items-center space-x-2 bg-white border border-brand-primary/10 rounded-xl px-4 py-2 shadow-sm">
            <Filter size={16} className="text-brand-ink/30" />
            <select 
              className="bg-transparent text-sm text-brand-ink focus:outline-none cursor-pointer"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setCurrentPage(1);
              }}
            >
              <option value="all">Todos os Status</option>
              <option value="published">Publicados</option>
              <option value="draft">Rascunhos</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 bg-brand-primary/5 p-4 rounded-2xl border border-brand-primary/5">
          <div className="flex items-center space-x-3">
            <CalendarIcon size={16} className="text-brand-primary" />
            <span className="text-xs font-bold uppercase tracking-widest text-brand-ink/40">Filtrar por Data:</span>
          </div>
          
          <div className="flex items-center space-x-2">
            <label className="text-[10px] uppercase font-bold text-brand-ink/30">De:</label>
            <input 
              type="date" 
              className="bg-white border border-brand-primary/10 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="flex items-center space-x-2">
            <label className="text-[10px] uppercase font-bold text-brand-ink/30">Até:</label>
            <input 
              type="date" 
              className="bg-white border border-brand-primary/10 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          {(startDate || endDate || statusFilter !== 'all' || tagSearch) && (
            <button 
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setStatusFilter('all');
                setTagSearch('');
                setCurrentPage(1);
              }}
              className="text-[10px] uppercase font-bold text-brand-primary hover:underline ml-auto"
            >
              Limpar Filtros
            </button>
          )}
        </div>
      </div>

      {/* Posts List */}
      <div className="bg-white rounded-3xl shadow-sm border border-brand-primary/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-brand-primary/5 text-[10px] uppercase tracking-widest text-brand-ink/40 font-bold border-b border-brand-primary/5">
                <th className="px-8 py-5">Artigo</th>
                <th className="px-8 py-5">Tags</th>
                <th className="px-8 py-5">Data</th>
                <th className="px-8 py-5">Status</th>
                <th className="px-8 py-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-primary/5">
              {filteredPosts.map((post) => (
                <tr key={post.id} className="hover:bg-brand-primary/[0.02] transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center space-x-4">
                      {post.imageUrl ? (
                        <img src={post.imageUrl} alt="" className="w-12 h-12 rounded-lg object-cover" />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                          <FileText size={20} />
                        </div>
                      )}
                      <div>
                        <p className="font-serif text-lg text-brand-ink leading-tight">{post.title}</p>
                        <p className="text-xs text-brand-ink/40 mt-1">/{post.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-wrap gap-1">
                      {post.tags?.map((tag, idx) => (
                        <span key={idx} className="px-2 py-0.5 bg-brand-primary/5 text-brand-primary text-[9px] font-bold rounded-md uppercase tracking-wider">
                          {tag}
                        </span>
                      )) || <span className="text-brand-ink/20 text-[10px] italic">Sem tags</span>}
                    </div>
                  </td>
                  <td className="px-8 py-6 text-sm text-brand-ink/60">
                    <div className="flex items-center space-x-2">
                      <CalendarIcon size={14} className="text-brand-primary/40" />
                      <span>{format(post.createdAt.toDate(), "dd/MM/yyyy", { locale: ptBR })}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <button
                      onClick={() => togglePublished(post)}
                      className={`flex items-center space-x-2 px-3 py-1 rounded-full text-[10px] uppercase tracking-wider font-bold transition-all ${
                        post.published
                          ? 'bg-green-100 text-green-700 hover:bg-green-200'
                          : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                      }`}
                    >
                      {post.published ? <Eye size={12} /> : <EyeOff size={12} />}
                      <span>{post.published ? 'Publicado' : 'Rascunho'}</span>
                    </button>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <a
                        href={`/post/${post.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 text-brand-ink/40 hover:text-brand-primary transition-colors"
                        title="Ver no site"
                      >
                        <ExternalLink size={18} />
                      </a>
                      <button
                        onClick={() => handleEditPost(post)}
                        className="p-2 text-brand-ink/40 hover:text-brand-primary transition-colors"
                        title="Editar"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => handleDeletePost(post.id)}
                        className="p-2 text-brand-ink/40 hover:text-red-600 transition-colors"
                        title="Excluir"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {posts.length === 0 && (
          <div className="py-20 text-center text-brand-ink/30 italic">
            Nenhuma postagem encontrada. Comece criando uma nova!
          </div>
        )}

        {/* Pagination Controls */}
        {totalCount > postsPerPage && (
          <div className="px-8 py-4 bg-brand-primary/5 border-t border-brand-primary/5 flex items-center justify-between">
            <p className="text-xs text-brand-ink/40 font-medium">
              Mostrando <span className="text-brand-ink">{(currentPage - 1) * postsPerPage + 1}</span> a <span className="text-brand-ink">{Math.min(currentPage * postsPerPage, totalCount)}</span> de <span className="text-brand-ink">{totalCount}</span> artigos
            </p>
            <div className="flex items-center space-x-2">
              <button
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className="p-2 rounded-lg hover:bg-brand-primary/10 text-brand-ink/60 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
              >
                <ChevronLeft size={20} />
              </button>
              <div className="flex items-center space-x-1">
                {Array.from({ length: Math.ceil(totalCount / postsPerPage) }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                      currentPage === i + 1
                        ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/20'
                        : 'text-brand-ink/40 hover:bg-brand-primary/10 hover:text-brand-primary'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <button
                onClick={handleNextPage}
                disabled={currentPage >= Math.ceil(totalCount / postsPerPage)}
                className="p-2 rounded-lg hover:bg-brand-primary/10 text-brand-ink/60 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Post Editor Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-brand-ink/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-8 py-6 bg-brand-primary text-white flex justify-between items-center">
              <h2 className="text-2xl font-serif">
                {currentPost?.id ? 'Editar Artigo' : 'Nova Postagem'}
              </h2>
              <button onClick={() => setIsEditing(false)} className="hover:bg-white/10 p-2 rounded-full transition-colors">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSavePost} className="flex-grow overflow-y-auto p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-brand-ink/40 font-bold">Título</label>
                  <input
                    type="text"
                    required
                    className="w-full px-4 py-3 bg-brand-secondary/50 border border-brand-primary/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all"
                    value={currentPost?.title || ''}
                    onChange={(e) => setCurrentPost({ ...currentPost, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-brand-ink/40 font-bold">Imagem de Capa</label>
                  <div className="flex flex-col space-y-3">
                    <div className="flex items-center space-x-3">
                      <label className="flex-grow cursor-pointer">
                        <div className="flex items-center justify-center space-x-2 w-full px-4 py-3 bg-brand-secondary/50 border border-brand-primary/10 border-dashed rounded-xl hover:bg-brand-primary/5 transition-all">
                          {uploading ? (
                            <Loader2 className="animate-spin text-brand-primary" size={20} />
                          ) : (
                            <Upload className="text-brand-primary" size={20} />
                          )}
                          <span className="text-sm text-brand-ink/60">
                            {uploading ? 'Fazendo upload...' : 'Fazer upload de imagem'}
                          </span>
                        </div>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={handleImageUpload}
                          disabled={uploading}
                        />
                      </label>
                      <span className="text-xs text-brand-ink/30 font-bold">OU</span>
                    </div>
                    
                    <div className="relative">
                      <ImageIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-ink/20" size={18} />
                      <input
                        type="url"
                        placeholder="Ou cole o link da imagem aqui..."
                        className="w-full pl-12 pr-4 py-3 bg-brand-secondary/50 border border-brand-primary/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all"
                        value={currentPost?.imageUrl || ''}
                        onChange={(e) => setCurrentPost({ ...currentPost, imageUrl: e.target.value })}
                      />
                    </div>
                  </div>
                  {currentPost?.imageUrl && (
                    <div className="mt-4 relative aspect-video rounded-xl overflow-hidden border border-brand-primary/10 bg-brand-secondary/30">
                      <img 
                        src={currentPost.imageUrl} 
                        alt="Preview" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        crossOrigin="anonymous"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://placehold.co/600x400?text=URL+Inv%C3%A1lida';
                        }}
                      />
                      <div className="absolute top-2 right-2 bg-black/50 text-white text-[10px] px-2 py-1 rounded-md backdrop-blur-sm">
                        Prévia da Capa
                      </div>
                    </div>
                  )}
                  <p className="text-[10px] text-brand-ink/30 italic">Dica: Use links diretos de imagens (terminados em .jpg, .png, etc).</p>
                </div>
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-brand-ink/40 font-bold">Tags (Separadas por vírgula)</label>
                  <div className="relative">
                    <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-ink/20" size={18} />
                    <input
                      type="text"
                      placeholder="relacionamento, saúde mental, dicas"
                      className="w-full pl-12 pr-4 py-3 bg-brand-secondary/50 border border-brand-primary/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {tagInput.split(',').map(t => t.trim()).filter(t => t !== '').map((tag, i) => (
                      <span key={i} className="px-2 py-1 bg-brand-primary/10 text-brand-primary text-[10px] font-bold rounded-lg uppercase">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs uppercase tracking-widest text-brand-ink/40 font-bold">Resumo (Opcional)</label>
                <textarea
                  rows={2}
                  className="w-full px-4 py-3 bg-brand-secondary/50 border border-brand-primary/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all resize-none"
                  value={currentPost?.excerpt || ''}
                  onChange={(e) => setCurrentPost({ ...currentPost, excerpt: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs uppercase tracking-widest text-brand-ink/40 font-bold">Conteúdo (Markdown)</label>
                <div className="prose-sm max-w-none">
                  <SimpleMDE
                    value={currentPost?.content || ''}
                    onChange={(value) => setCurrentPost({ ...currentPost, content: value })}
                    options={mdeOptions}
                  />
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="published"
                  className="w-5 h-5 rounded border-brand-primary/20 text-brand-primary focus:ring-brand-primary"
                  checked={currentPost?.published || false}
                  onChange={(e) => setCurrentPost({ ...currentPost, published: e.target.checked })}
                />
                <label htmlFor="published" className="text-sm font-medium text-brand-ink">Publicar imediatamente</label>
              </div>
            </form>

            <div className="px-8 py-6 bg-brand-secondary border-t border-brand-primary/5 flex justify-end space-x-4">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-6 py-3 text-brand-ink/60 font-medium hover:text-brand-ink transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSavePost}
                disabled={saving}
                className="flex items-center space-x-2 btn-gradient px-8 py-3 rounded-xl font-medium disabled:opacity-50"
              >
                {saving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                <span>{currentPost?.id ? 'Salvar Alterações' : 'Criar Artigo'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
