# Simulador de Gestão de Inventário

Aplicação web desenvolvida para simular processos de controle de estoque e auditoria de inventário. Permite cadastrar produtos, registrar contagens físicas, comparar os resultados com os saldos do sistema e acompanhar divergências e seus impactos financeiros.

Também conta com importação de dados por planilhas Excel e exportação dos resultados em CSV.

---

## Funcionalidades

### Dashboard (`/`)
- Visualização da acuracidade do estoque, com meta de 98%.
- Indicadores de itens contados, pendentes e com divergências.
- Cálculo do impacto financeiro das diferenças entre o estoque físico e o sistêmico, incluindo perdas e ganhos.
- Gráficos de acuracidade dos últimos 7 dias e impacto financeiro por item.
- Listagem de produtos com divergências e itens que ainda precisam ser contados.
- Atalho para realizar uma nova contagem diretamente pelo dashboard.

### Contagem de Estoque (`/contagem`)
- Registro de contagens físicas sem exibir o saldo sistêmico ao operador, seguindo o processo de contagem cega.
- Busca de produtos por código, nome ou localização.
- Seleção de produtos diretamente pelo dashboard.
- Histórico das últimas contagens realizadas.

### Gestão de Itens (`/itens`)
- Listagem de produtos com opções de busca e ordenação.
- Cadastro e edição de produtos com as seguintes informações: SKU, descrição, unidade de medida, saldo sistêmico, custo unitário e localização.
- Upload de fotos dos produtos, com compressão automática.
- Importação de produtos em lote por arquivos `.xlsx`, `.xls` e `.csv`.

### Exportação de Dados (`/exportar`)
- Exportação dos saldos sistêmicos e das contagens realizadas em CSV.
- Arquivos configurados para facilitar a abertura no Excel em português, utilizando UTF-8 BOM, separador `;` e vírgula como separador decimal.
- Prévia dos dados antes da exportação.

### Controle de Acesso (`/login` e `/configuracoes`)
- Autenticação por sessão e proteção de rotas utilizando Middleware e Server Actions.
- **Aluno:** acesso ao dashboard, contagem, cadastro e edição de produtos, importação e exportação de dados.
- **Administrador (Professor):** acesso a todas as funcionalidades, incluindo gerenciamento de usuários, exclusão de produtos e a opção de zerar a aula.
- A opção **Zerar Aula** remove as contagens realizadas, mantendo os produtos cadastrados e os usuários.

### Interface
- Layout responsivo para desktop e dispositivos móveis.
- Tema escuro.
- Navegação superior no desktop e barra de navegação inferior no mobile.

---

## Tecnologias utilizadas

- **Framework:** [Next.js](https://nextjs.org/) (App Router)
- **Linguagem:** [TypeScript](https://www.typescriptlang.org/)
- **Estilização:** [Tailwind CSS](https://tailwindcss.com/)
- **Ícones:** [Lucide React](https://lucide.dev/)
- **ORM:** [Prisma ORM](https://www.prisma.io/)
- **Banco de dados:** [Supabase](https://supabase.com/) (PostgreSQL)
- **Manipulação de planilhas:** [SheetJS (xlsx)](https://sheetjs.com/)

---

## Como executar o projeto

### Pré-requisitos

- [Node.js](https://nodejs.org/) versão 18 ou superior.
- Projeto configurado no [Supabase](https://supabase.com/) ou outro banco de dados PostgreSQL.

### Instalação

**1. Clone o repositório:**

```bash
git clone https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git
cd SEU-REPOSITORIO
```

**2. Instale as dependências:**

```bash
npm install
```

**3. Configure a variável de ambiente:**

Crie um arquivo `.env` na raiz do projeto e adicione a URL de conexão com o banco de dados:

```env
DATABASE_URL="postgresql://USUARIO:SENHA@HOST:PORTA/postgres?pgbouncer=true"
```

Substitua os valores pelos dados de conexão do seu banco PostgreSQL.

**4. Configure o banco de dados:**

Execute os comandos abaixo para sincronizar o banco com o schema do Prisma e gerar o cliente:

```bash
npx prisma db push
npx prisma generate
```

**5. Inicie o servidor:**

```bash
npm run dev
```

Após iniciar, acesse o projeto pelo endereço:

```text
http://localhost:3000
```
