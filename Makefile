.PHONY: up down build test docker-test logs health

# Sobe o container da aplicação (http://localhost:3000)
up:
	docker compose up -d --build superagente-app

# Para e remove os containers
down:
	docker compose down

# Executa toda a suíte de testes dentro do container Docker isolado
docker-test:
	docker compose --profile test run --rm --build superagente-test

# Executa os testes localmente via Vitest
test:
	npm test

# Acompanha os logs do container
logs:
	docker compose logs -f superagente-app

# Verifica saúde da API e estatísticas da base RAG (BR / US / SHARED)
health:
	curl -s http://localhost:3000/api/knowledge | npx -y json || curl -s http://localhost:3000/api/knowledge
