import React from 'react';
import { Link } from 'react-router-dom';
import { Post } from '../types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowRight, Calendar, User } from 'lucide-react';

export default function PostCard({ post }: { post: Post }) {
  return (
    <article className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 border border-brand-primary/5 flex flex-col h-full">
      {post.imageUrl && (
        <div className="relative h-56 overflow-hidden">
          <img
            src={post.imageUrl}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            referrerPolicy="no-referrer"
            crossOrigin="anonymous"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>
      )}
      <div className="p-8 flex flex-col flex-grow">
        <div className="flex items-center space-x-4 text-[10px] uppercase tracking-widest text-brand-primary/60 mb-4">
          <span className="flex items-center space-x-1">
            <Calendar size={12} />
            <span>{format(post.createdAt.toDate(), "dd 'de' MMMM, yyyy", { locale: ptBR })}</span>
          </span>
          {post.authorName && (
            <span className="flex items-center space-x-1">
              <User size={12} />
              <span>{post.authorName}</span>
            </span>
          )}
        </div>
        <h3 className="font-serif text-2xl text-brand-ink mb-4 leading-tight group-hover:text-brand-primary transition-colors">
          <Link to={`/post/${post.slug}`}>{post.title}</Link>
        </h3>
        <p className="text-brand-ink/60 text-sm leading-relaxed mb-6 line-clamp-3">
          {post.excerpt || post.content.substring(0, 150) + '...'}
        </p>
        <div className="mt-auto pt-6 border-t border-brand-primary/5">
          <Link
            to={`/post/${post.slug}`}
            className="inline-flex items-center space-x-2 text-sm font-medium text-brand-primary hover:text-brand-accent transition-colors group/link"
          >
            <span>Ler mais</span>
            <ArrowRight size={16} className="group-hover/link:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </article>
  );
}
