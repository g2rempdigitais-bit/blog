import React from 'react';
import { ExternalLink, MessageCircle } from 'lucide-react';

export default function OfferSection() {
  return (
    <section className="bg-brand-primary/5 border-y border-brand-primary/10 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center space-x-6">
            <div className="w-16 h-16 rounded-2xl bg-brand-primary/10 flex items-center justify-center text-brand-primary shrink-0">
              <MessageCircle size={32} />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-brand-primary mb-2 block">Oferta Especial</span>
              <h3 className="text-2xl md:text-3xl font-serif text-brand-ink leading-tight mb-2">
                Transforme seu Relacionamento
              </h3>
              <p className="text-sm md:text-base text-brand-ink/60 max-w-xl">
                Descubra como fortalecer seus vínculos afetivos com meus cursos exclusivos ou agende sua terapia online.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            <a 
              href="https://psicologakarinnebruno.com/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-center space-x-2 w-full sm:w-auto px-8 py-4 bg-brand-primary text-white rounded-2xl font-medium text-sm hover:bg-brand-primary/90 transition-all shadow-xl shadow-brand-primary/20 hover:scale-[1.02]"
            >
              <span>Conhecer o Produto</span>
              <ExternalLink size={18} />
            </a>

            <a 
              href="https://psicologakarinnebruno.com.br/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-center w-full sm:w-auto px-8 py-4 bg-white text-brand-primary rounded-2xl font-medium text-sm border border-brand-primary/10 hover:bg-brand-primary/5 transition-all hover:scale-[1.02]"
            >
              <span>Agendar Terapia Online</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
