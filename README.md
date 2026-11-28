# Observatório de Dados SEDES

Protótipo navegável para o **Observatório de Dados da Secretaria de Desenvolvimento Social (SEDES) de Alagoinhas**. O projeto reúne as telas do painel institucional e o fluxo móvel de entrevista.

> Este repositório contém apenas a interface do protótipo. Os dados são fictícios e não há conexão com banco de dados ou serviços da SEDES.

## Como executar

Não é necessário instalar dependências, usar npm ou compilar o projeto.

### Opção 1: abrir diretamente

Abra o arquivo `index.html` em um navegador atualizado. A tela inicial permite escolher o ambiente.

### Opção 2: iniciar um servidor local

No PowerShell, entre na pasta do projeto e execute:

```powershell
py -m http.server 8000
```

Depois, acesse <http://localhost:8000>. Para encerrar o servidor, volte ao PowerShell e pressione `Ctrl+C`.

Se o comando `py` não estiver disponível, tente `python -m http.server 8000`.

## Ambientes e funcionalidades

### Painel administrativo

- Visão geral e análise de dados com filtros combináveis, indicadores, gráficos, mapa esquemático e matriz de cruzamento.
- Coleta de Dados com filtros e consulta dos registros demonstrativos.
- Acesso administrativo a usuários, qualidade dos dados, ciclos de pesquisa, questionários e formulários externos.
- Identificadores pessoais ficam ocultos por padrão nas tabelas. Na demonstração, o administrador pode revelar um registro temporariamente.
- Tela ilustrativa de “Pergunte aos dados” para uma futura experiência de consulta em linguagem natural.

### Painel do membro da SEDES

- Visão geral, análise de dados e consulta da base.
- Os resultados são apresentados de forma anonimizada. Contagens de grupos pequenos podem ser suprimidas na análise.
- Acesso à tela demonstrativa “Pergunte aos dados”.

### Fluxo do entrevistador

- Interface móvel demonstrativa para o trabalho de entrevista em campo.

### Formulário eletrônico externo

- Pesquisa temática anônima e voluntária de diversidade e cidadania.
- Na entrada do fluxo, escolha a apresentação desktop ou mobile.
- O questionário percorre apresentação, consentimento, três etapas de perguntas, revisão e conclusão.
- Também há telas demonstrativas de desistência, falha no envio, pesquisa encerrada e formulário indisponível.
- Para abrir diretamente os estados alternativos, use `?form=falha`, `?form=encerrada` ou `?form=indisponivel` no endereço local, por exemplo `http://localhost:8000/?form=encerrada`.

## Dados e limitações

- A base analítica é sintética, gerada localmente no navegador para demonstrar variações e cruzamentos dos filtros. Não representa pessoas ou estatísticas reais.
- Autenticação, controle de acesso e proteção de dados são simulados pela interface. Como os arquivos e dados ficam no navegador, isso **não substitui controles de segurança no servidor**.
- Filtros e alterações atuam apenas durante a sessão do protótipo; não há persistência em banco de dados.
- A tela de chat não executa consultas Text-to-SQL.
- Botões de exportação demonstram a interação, mas não geram arquivos reais.
- Links externos e outros fluxos de gestão são demonstrativos e não publicam formulários nem atualizam sistemas externos.
- As fontes DM Sans e Manrope são carregadas pelo Google Fonts quando há conexão com a internet; sem conexão, fontes alternativas do dispositivo são usadas.

## Arquivos principais

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Estrutura da aplicação, tela inicial e biblioteca de ícones |
| `styles.css` | Estilos e layouts responsivos |
| `app.js` | Painéis institucionais, dados demonstrativos, navegação e interações |
| `interviewer.js` | Telas e interações do fluxo móvel do entrevistador |
| `oq_fazer.txt` | Anotação de trabalho do projeto |

## Tecnologias

HTML, CSS e JavaScript nativos. O projeto não utiliza framework nem dependências externas de JavaScript.
