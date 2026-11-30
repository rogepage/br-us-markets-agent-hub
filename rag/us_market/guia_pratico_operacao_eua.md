# Guia Prático de Operação no Mercado Americano (NYSE / NASDAQ / CME)

## Passo a passo para enviar ordens em Corretora Americana (Market, Limit, Stop-Limit e Trailing Stop)
Tags: eua, nyse, nasdaq, ordens, market order, limit order, stop limit, trailing stop, extended hours, gtc

Ao operar Stocks e ETFs nas corretoras americanas (como Interactive Brokers, Charles Schwab/thinkorswim, Avenue ou Nomad):
1. **Quantidade em Ações (*Shares*) ou em Dólares (*Fractional*)**:
   - Você pode comprar **1 ação inteira** (ex.: `1 AAPL`) ou frações em dólar (ex.: `US$ 50 de NVDA`), sem necessidade de lote de 100 ações.
2. **Escolha do Tipo de Ordem**:
   - **Market**: Execução imediata ao melhor preço nacional vigente (**NBBO**).
   - **Limit**: Define o preço máximo de compra ou mínimo de venda (obrigatória no *Pre-Market* e *After-Hours*).
   - **Stop-Limit**: Ao atingir o preço de disparo (*Stop*), envia uma ordem limitada até o preço *Limit*.
   - **Trailing Stop**: Stop automático que acompanha a alta do ativo mantendo uma distância fixa em dólares (`$`) ou percentual (`%`).
3. **Time in Force (Validade)**:
   - **`DAY`**: Válida apenas para o pregão regular de hoje (`09:30–16:00 ET`).
   - **`GTC` (*Good 'Til Canceled*)**: Permanece aberta até ser executada ou cancelada (geralmente expira após 60–180 dias).
   - **`EXT` / `GTC_EXT`**: Habilita execução nas sessões estendidas (*Pre-Market* e *After-Hours*).

## Como funcionam as Gregas (Delta, Theta, Vega) e Implied Volatility em Options nos EUA
Tags: options, opcoes eua, gregas, delta, theta, vega, implied volatility, iv, cboe, 0dte, leaps

O mercado americano de **Options** (CBOE) é precificado com base nas **Gregas** e na **Volatilidade Implícita (IV)**:
- **Delta ($\Delta$)**: Mede quanto o preço da opção varia para cada **US$ 1,00** de movimento na ação subjacente (também serve como estimativa aproximada da probabilidade de a opção expirar *In-The-Money — ITM*).
- **Theta ($\Theta$)**: Representa o desgaste diário pelo tempo (*Time Decay*). Compradores de opções perdem Theta diariamente, enquanto vendedores (*Covered Call*, *Cash-Secured Put*, *Iron Condor*) ganham com a passagem do tempo.
- **Vega ($\nu$)**: Mede a sensibilidade do prêmio à variação da **Implied Volatility (IV)**. Antes de balanços (*Earnings*), a IV sobe e encarece as opções; logo após o balanço, ocorre o **IV Crush** (queda brusca da volatilidade implícita).
- **Lembrando**: Cada contrato de opção nos EUA equivale a **100 ações**, portanto um prêmio cotado a `US$ 1.50` custa **`US$ 150,00`** por contrato.

## Guia Prático da Lei 14.754/2023 e W-8BEN para Brasileiros nos EUA
Tags: lei 14754, w-8ben, ir exterior, 15%, dividendos eua, declaracao anual, estate tax

Para residentes fiscais no Brasil que investem diretamente em corretoras nos EUA:
1. **Na fonte nos EUA (com `W-8BEN` ativo)**:
   - **Dividendos**: Retenção automática de **30%** pela corretora americana.
   - **Ganho de Capital**: **0%** de imposto retido nos EUA.
2. **No Brasil (Lei 14.754/2023)**:
   - Não há mais pagamento mensal de Carnê-Leão ou GCAP para ações/ETFs no exterior.
   - A apuração agora é **anual**, diretamente na **Declaração de Ajuste Anual (DAA)** do Imposto de Renda, à alíquota fixa de **15%** sobre o lucro líquido realizado em reais (permitindo compensar prejuízos com lucros no exterior).
   - Os **30% já retidos nos EUA sobre dividendos** são informados como imposto pago no exterior para compensação, evitando bitributação no Brasil.
