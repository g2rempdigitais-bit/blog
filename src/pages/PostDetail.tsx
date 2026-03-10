import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { Post, OperationType } from '../types';
import { handleFirestoreError } from '../utils';
import Markdown from 'react-markdown';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowLeft, Calendar, User, Share2, Clock } from 'lucide-react';
import { Helmet } from 'react-helmet-async';

export default function PostDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = React.useState<Post | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchPost = async () => {
      try {
        const q = query(
          collection(db, 'posts'),
          where('slug', '==', slug),
          limit(1)
        );
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const doc = querySnapshot.docs[0];
          setPost({ id: doc.id, ...doc.data() } as Post);
        }
        setLoading(false);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `posts/${slug}`);
      }
    };

    fetchPost();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <Helmet>
          <title>Carregando... | Blog Karinne Bruno</title>
        </Helmet>
        <div className="animate-pulse space-y-8">
          <div className="h-8 bg-brand-primary/10 rounded w-3/4 mx-auto" />
          <div className="h-4 bg-brand-primary/10 rounded w-1/4 mx-auto" />
          <div className="h-96 bg-brand-primary/10 rounded" />
          <div className="space-y-4">
            <div className="h-4 bg-brand-primary/10 rounded" />
            <div className="h-4 bg-brand-primary/10 rounded" />
            <div className="h-4 bg-brand-primary/10 rounded w-5/6" />
          </div>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <Helmet>
          <title>Artigo não encontrado | Blog Karinne Bruno</title>
        </Helmet>
        <h1 className="text-3xl font-serif text-brand-ink mb-6">Artigo não encontrado</h1>
        <Link to="/" className="text-brand-primary hover:underline">Voltar para o blog</Link>
      </div>
    );
  }

  const seoDescription = post.excerpt || post.content.substring(0, 160).replace(/[#*`]/g, '') + '...';

  return (
    <article className="pb-24">
      <Helmet>
        <title>{post.title} | Blog Karinne Bruno</title>
        <meta name="description" content={seoDescription} />
        <meta name="keywords" content={`psicologia, ${post.title.toLowerCase()}, Karinne Bruno`} />
        
        {/* Open Graph / Facebook */}
        <meta property="og:type" content="article" />
        <meta property="og:url" content={window.location.href} />
        <meta property="og:title" content={`${post.title} | Blog Karinne Bruno`} />
        <meta property="og:description" content={seoDescription} />
        {post.imageUrl && <meta property="og:image" content={post.imageUrl} />}
        <meta property="article:published_time" content={post.createdAt.toDate().toISOString()} />
        <meta property="article:author" content={post.authorName || 'Karinne Bruno'} />

        {/* Twitter */}
        <meta property="twitter:card" content="summary_large_image" />
        <meta property="twitter:url" content={window.location.href} />
        <meta property="twitter:title" content={`${post.title} | Blog Karinne Bruno`} />
        <meta property="twitter:description" content={seoDescription} />
        {post.imageUrl && <meta property="twitter:image" content={post.imageUrl} />}
      </Helmet>

      {/* Hero Section */}
      <div className="bg-white border-b border-brand-primary/5 pt-16 pb-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link to="/" className="inline-flex items-center space-x-2 text-sm text-brand-ink/40 hover:text-brand-primary transition-colors mb-8 group">
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
            <span>Voltar ao Blog</span>
          </Link>

          <div className="flex items-center space-x-4 text-[10px] uppercase tracking-widest text-brand-primary/60 mb-6 font-medium">
            <span className="flex items-center space-x-1">
              <Calendar size={12} />
              <span>{format(post.createdAt.toDate(), "dd 'de' MMMM, yyyy", { locale: ptBR })}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Clock size={12} />
              <span>{Math.ceil(post.content.split(' ').length / 200)} min de leitura</span>
            </span>
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif text-brand-ink leading-tight mb-8">
            {post.title}
          </h1>

          <div className="flex items-center justify-between py-6 border-t border-brand-primary/5">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                <User size={20} />
              </div>
              <div>
                <p className="text-sm font-medium text-brand-ink">{post.authorName || 'Karinne Bruno'}</p>
                <p className="text-[10px] text-brand-ink/40 uppercase tracking-wider">Psicóloga Clínica</p>
              </div>
            </div>
            <button
              onClick={() => navigator.share?.({ title: post.title, url: window.location.href })}
              className="p-2 rounded-full hover:bg-brand-primary/5 text-brand-ink/40 hover:text-brand-primary transition-colors"
            >
              <Share2 size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Featured Image */}
      {post.imageUrl && (
        <div className="max-w-5xl mx-auto px-4 -mt-8 mb-16">
          <div className="aspect-video rounded-3xl overflow-hidden shadow-2xl border-8 border-white">
            <img
              src={post.imageUrl}
              alt={post.title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
              crossOrigin="anonymous"
            />
          </div>
        </div>
      )}

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="markdown-body">
          <Markdown>{post.content}</Markdown>
        </div>

        {/* Footer CTA */}
        <div className="mt-20 p-10 bg-brand-primary rounded-3xl text-white text-center">
          <h3 className="text-3xl font-serif mb-4">Precisa de ajuda profissional?</h3>
          <p className="text-white/80 mb-8 max-w-md mx-auto">
            Agende uma sessão e comece hoje mesmo a transformar seu relacionamento e sua saúde mental.
          </p>
          <a
            href="https://wa.me/558592755866"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block btn-gradient px-8 py-4 rounded-full font-medium"
          >
            Marcar Consulta agora
          </a>
        </div>
      </div>
    </article>
  );
}
