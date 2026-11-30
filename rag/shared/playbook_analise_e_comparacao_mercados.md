# Playbook Operacional e Glossário Bilíngue (Brasil B3 ↔ EUA NYSE/NASDAQ)

## Checklist Operacional Antes de Abrir uma Operação (Brasil vs. EUA)
Tags: checklist, operacao, gestao de risco, pregao, horario, liquidacao, b3, nyse, nasdaq

Antes de enviar qualquer ordem na **B3** ou na **NYSE/NASDAQ**:
1. **Verifique o Horário e Liquidez**:
   - Na **B3**: Pregão regular das `10h00 às 16h55 BRT` (ou `17h55` no inverno dos EUA); evite ordens a mercado na abertura (`10h00`) ou no After-Market.
   - Nos **EUA**: Pregão regular das `09:30 às 16:00 ET`; no *Pre-Market* e *After-Hours* use **exclusivamente Ordem Limitada**.
2. **Confira o Calendário de Eventos**:
   - Brasil: Decisão da Selic (**COPOM**), IPCA e Data Com/Data Ex da ação.
   - EUA: Decisão de juros do Fed (**FOMC**), **Non-Farm Payroll**, **CPI** e **Earnings** (`BMO`/`AMC`).
3. **Defina o Tamanho da Posição (*Position Sizing*) e Stop Loss**:
   - Limite o risco da operação a **1%–2% do capital total** calculando `Quantidade = Risco Máximo / (Entrada - Stop)`.
4. **Confira Regras de Conta e Liquidação**:
   - Brasil (`D+2`): Respeite o saldo projetado para não ficar negativo na liquidação.
   - EUA (`T+1`): Em **Margin Account** abaixo de US$ 25.000, respeite o limite de no máximo **3 Day Trades em 5 dias úteis** (Regra PDT); em **Cash Account**, opere apenas com *Settled Cash* para evitar **GFV**.

## Glossário Bilíngue Essencial: Mercado Brasileiro (B3) ↔ Mercado Americano (Wall Street)
Tags: glossario, termos, traducao, b3, wall street, nyse, nasdaq, cvm, sec, fgc, sipc

| Conceito | No Brasil (B3) 🇧🇷 | Nos EUA (NYSE / NASDAQ) 🇺🇸 |
| :--- | :--- | :--- |
| **Regulador Principal** | CVM (Comissão de Valores Mobiliários) | SEC (Securities and Exchange Commission) / FINRA |
| **Proteção de Custódia/Caixa** | FGC (até R$ 250 mil em renda fixa bancária) + Custódia B3 no CPF | SIPC (até US$ 500 mil na corretora) + FDIC (até US$ 250 mil em bancos) |
| **Ação** | Ação ON (`3`), PN (`4`) ou Unit (`11`) | Stock / Common Share |
| **Fundo Imobiliário** | FII (final `11`, rendimentos isentos PF) | REIT (tributação de dividendos na fonte) |
| **Aluguel de Ações / Venda a Descoberto** | BTC (Doador / Tomador) | Stock Loan / Short Selling (ETB / HTB / Reg T) |
| **Títulos Públicos** | Tesouro Direto (Selic, IPCA+, Prefixado) | US Treasuries (T-Bills, T-Notes, T-Bonds) |
| **Guia de Imposto** | DARF código `6015` (mensal) | Formulário `W-8BEN` (EUA) + DAA anual 15% (Brasil) |
| **Livro de Ofertas** | Book de Ofertas / Times & Trades | Order Book (Level 2) / Time & Sales |
