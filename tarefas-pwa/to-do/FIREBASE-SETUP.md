# Configurar o Firebase

## 1. Criar o projeto
1. Acesse https://console.firebase.google.com
2. "Adicionar projeto" → dê um nome → pode desativar o Google Analytics se quiser, não é necessário.

## 2. Ativar login por e-mail e senha
1. No menu lateral: **Build > Authentication**
2. Aba "Sign-in method" → clique em "E-mail/senha" → ative → salvar.

## 3. Criar o banco de dados (Firestore)
1. No menu lateral: **Build > Firestore Database**
2. "Criar banco de dados" → modo de produção → escolha a região mais próxima (ex: `southamerica-east1` para o Brasil).
3. Depois de criado, vá na aba "Regras" e cole o conteúdo do arquivo `firestore.rules` que já está nessa pasta, substituindo o que tiver lá. Clique em "Publicar".

Isso garante que cada pessoa só acessa as próprias tarefas.

## 4. Pegar as chaves do projeto
1. Clique na engrenagem (canto superior esquerdo) → "Configurações do projeto"
2. Em "Seus aplicativos", clique no ícone `</>` (Web) → dê um nome (ex: "tarefas-web") → registrar app. Não precisa marcar Firebase Hosting nessa tela.
3. Vai aparecer um objeto `firebaseConfig` parecido com este:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "seu-projeto.firebaseapp.com",
  projectId: "seu-projeto",
  storageBucket: "seu-projeto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

4. Copie esses valores e cole no arquivo `index.html`, substituindo o bloco `firebaseConfig` que está perto do topo do `<script>` (procure por `SUA_API_KEY`).

## 5. Publicar (deploy)

No computador, com Node.js instalado:

```bash
npm install -g firebase-tools
firebase login
cd pasta-onde-estao-os-arquivos
firebase init hosting
```

Durante o `firebase init hosting`:
- Escolha "Use an existing project" e selecione o projeto que você criou
- Public directory: aperte Enter para aceitar o padrão, ou aponte para a pasta atual (`.`)
- Configure como single-page app: **Não**
- Sobrescrever arquivos existentes: **Não** (para não perder o `index.html` que você já tem)

Depois:

```bash
firebase deploy
```

Vai aparecer um link tipo `https://seu-projeto.web.app` — é esse link que você abre no celular e usa "Adicionar à tela inicial".

## Resumo do que muda no app
- As tarefas agora ficam salvas na nuvem (Firestore), associadas à sua conta — se você instalar em outro celular e logar com o mesmo e-mail, vê as mesmas tarefas.
- Tela de login pede e-mail e senha, com opção de criar conta e "esqueci minha senha".
- Sem configurar o `firebaseConfig`, o app mostra um aviso na tela de login e não deixa entrar.
