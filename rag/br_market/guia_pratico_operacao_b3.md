# Guia Prático de Operação na B3 (Mercado Brasileiro)

## Passo a passo para enviar sua primeira ordem de Ações, FIIs e ETFs na B3
Tags: b3, home broker, primeira ordem, comprar acoes, petr4f, lote fracionario, fii, etf

Para executar uma compra ou venda no Home Broker da sua corretora brasileira:
1. **Escolha o código (Ticker) correto**:
   - Para comprar de **1 a 99 ações**, adicione `F` no final (ex.: `PETR4F`, `VALE3F`, `ITUB4F`).
   - Para comprar **múltiplos de 100 ações**, use o ticker padrão (`PETR4`, `VALE3`).
   - Para **FIIs** (`HGLG11`), **ETFs** (`BOVA11`, `IVVB11`) e **BDRs** (`AAPL34`), o lote mínimo já é de **1 unidade** sem a letra `F`.
2. **Selecione o tipo de ordem**:
   - **Ordem Limitada**: Você informa exatamente o preço máximo que aceita pagar (recomendado para evitar *slippage* no mercado fracionário).
   - **Ordem a Mercado**: Executa na hora pelo melhor preço do book de ofertas.
3. **Defina a validade** (*Para o Dia*, *VTD* ou *VAC*), confira o valor total com a taxa da B3 (~0,03%) e envie com sua assinatura eletrônica.
4. **Liquidação (`D+2`)**: O débito/crédito financeiro na conta da corretora acontece em **2 dias úteis** após o negócio.

## Como calcular Preço Médio e emitir o DARF 6015 na prática
Tags: darf, 6015, imposto de renda, preco medio, swing trade, day trade, isencao 20 mil

O controle de Imposto de Renda na B3 é mensal e feito pelo próprio investidor:
1. **Cálculo do Preço Médio (PM)**:
   - Some o valor total pago nas compras (incluindo corretagem e emolumentos da B3) e divida pela quantidade total de ações/cotas.
   - *Exemplo*: Comprou 100 `VALE3` a R$ 60,00 (R$ 6.000) + R$ 1,80 de taxas = R$ 6.001,80. Seu PM é **R$ 60,018**.
2. **Verifique a regra de isenção (apenas Ações Swing Trade)**:
   - Se o **total vendido em ações no mês** for **menor ou igual a R$ 20.000,00**, o lucro em Swing Trade é **isento**.
   - Se ultrapassar R$ 20.000,00 (ou se for Day Trade, FII, ETF, BDR ou Futuro), calcule o lucro líquido: `(Valor da Venda - Taxas) - (Quantidade * Preço Médio)`.
3. **Abata prejuízos acumulados** da mesma categoria (Swing Trade com Swing Trade; Day Trade com Day Trade; FII com FII).
4. **Emissão do DARF (`6015`)**:
   - Aplique **15%** (Swing Trade) ou **20%** (Day Trade / FIIs), subtraia o IRRF retido na nota de corretagem ("dedo-duro") e pague o **DARF código `6015`** via SicalcWeb / banco até o **último dia útil do mês seguinte** (valores abaixo de R$ 10,00 acumulam para o mês seguinte).

## Usando Tesouro Selic como Reserva e Margem de Garantia na B3
Tags: tesouro selic, margem de garantia, b3, win, wdo, opcoes, renda fixa

Na B3, você não precisa deixar dinheiro parado em conta corrente rendendo zero para operar futuros (`WIN`/`WDO`), venda de opções ou mercado a termo:
- Ao investir em **Tesouro Selic (LFT)** ou **CDBs com liquidez diária** aceitos pela corretora, você pode **alocar esses títulos como Margem de Garantia na B3**.
- Seu capital continua rendendo próximo de **100% do CDI/Selic** enquanto serve de lastro para suas operações de derivativos na bolsa (respeitando o deságio/*haircut* aplicado pela B3).
