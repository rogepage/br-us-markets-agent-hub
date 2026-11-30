import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SuperAgente Financeiro (BR & US) — RAG Multi-Agente',
  description:
    'Orquestrador e Agentes Especialistas em Mercado Financeiro Brasileiro (B3) e Americano (NYSE/NASDAQ/CME) com RAG e Arquitetura Hexagonal.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
