(function(){

  // ============================================================
  // COLE AQUI a configuração do seu projeto Firebase.
  // Firebase Console > Configurações do projeto > Seus apps > SDK setup
  // Veja o passo a passo em FIREBASE-SETUP.md
  // ============================================================
  var firebaseConfig = {
    apiKey: "AIzaSyAMgjJP6aqF38aE5RPpOXPAh1vdfzvykFg",
    authDomain: "to-do-tarefas-f9555.firebaseapp.com",
    projectId: "to-do-tarefas-f9555",
    storageBucket: "to-do-tarefas-f9555.firebasestorage.app",
    messagingSenderId: "535453263297",
    appId: "1:535453263297:web:8b2dd91078c2ee096afb40"
  };
  // ============================================================

  var isConfigured = firebaseConfig.apiKey !== "SUA_API_KEY";

  if (!isConfigured) {
    document.getElementById('configWarning').style.display = 'block';
    document.getElementById('authForm').style.display = 'none';
  }

  if (isConfigured) {
    firebase.initializeApp(firebaseConfig);
    firebase.firestore().enablePersistence().catch(function(err) {
      console.warn('Erro na persistência offline:', err.code);
    });
  }

  var auth = isConfigured ? firebase.auth() : null;
  var db = isConfigured ? firebase.firestore() : null;

  var authScreen = document.getElementById('authScreen');
  var appScreen = document.getElementById('appScreen');
  var authError = document.getElementById('authError');
  var authSub = document.getElementById('authSub');
  var authSubmitBtn = document.getElementById('authSubmitBtn');
  var authToggleBtn = document.getElementById('authToggleBtn');
  var authToggleLabel = document.getElementById('authToggleLabel');
  var isSignUpMode = false;
  var unsubscribeTasks = null;

  function setError(msg){ authError.textContent = msg || ''; }

  function translateFirebaseError(code){
    var map = {
      'auth/invalid-email': 'E-mail inválido.',
      'auth/user-not-found': 'Conta não encontrada.',
      'auth/wrong-password': 'Senha incorreta.',
      'auth/invalid-credential': 'E-mail ou senha incorretos.',
      'auth/email-already-in-use': 'Já existe uma conta com esse e-mail.',
      'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
      'auth/missing-password': 'Digite uma senha.',
      'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde.'
    };
    return map[code] || 'Não foi possível concluir. Tente novamente.';
  }

  if (authToggleBtn) {
    authToggleBtn.onclick = function(){
      isSignUpMode = !isSignUpMode;
      setError('');
      if (isSignUpMode) {
        authSub.textContent = 'Crie sua conta';
        authSubmitBtn.textContent = 'Criar conta';
        authToggleLabel.textContent = 'Já tem conta?';
        authToggleBtn.textContent = 'Entrar';
      } else {
        authSub.textContent = 'Entre para ver suas tarefas';
        authSubmitBtn.textContent = 'Entrar';
        authToggleLabel.textContent = 'Ainda não tem conta?';
        authToggleBtn.textContent = 'Criar conta';
      }
    };
  }

  if (authSubmitBtn) {
    authSubmitBtn.onclick = function(){
      var email = document.getElementById('emailInput').value.trim();
      var pass = document.getElementById('passInput').value;
      if (!email || !pass) { setError('Preencha e-mail e senha.'); return; }
      setError('');
      authSubmitBtn.disabled = true;
      var action = isSignUpMode
        ? auth.createUserWithEmailAndPassword(email, pass)
        : auth.signInWithEmailAndPassword(email, pass);
      action.catch(function(err){
        setError(translateFirebaseError(err.code));
      }).finally(function(){
        authSubmitBtn.disabled = false;
      });
    };
  }

  var forgotBtn = document.getElementById('forgotBtn');
  if (forgotBtn) {
    forgotBtn.onclick = function(){
      var email = document.getElementById('emailInput').value.trim();
      if (!email) { setError('Digite seu e-mail acima primeiro.'); return; }
      auth.sendPasswordResetEmail(email).then(function(){
        setError('Enviamos um link de redefinição para o seu e-mail.');
      }).catch(function(err){
        setError(translateFirebaseError(err.code));
      });
    };
  }

  document.getElementById('logoutBtn').onclick = function(){
    if (auth) auth.signOut();
  };

  // ---------- App logic ----------

  var currentFilter = 'todas';
  var tasks = [];

  var todayLabel = document.getElementById('todayLabel');
  todayLabel.textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  var urgLabels = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };

  function daysAgo(createdAt){
    if (!createdAt) return 0;
    var ms = Date.now() - createdAt;
    return Math.max(0, Math.floor(ms / 86400000));
  }

  function ageLabel(days){
    if (days === 0) return 'Hoje';
    if (days === 1) return '1 dia';
    return days + ' dias';
  }

  function render(){
    var list = document.getElementById('taskList');
    var filtered = tasks.filter(function(t){
      if (currentFilter === 'pendentes') return !t.done;
      if (currentFilter === 'concluidas') return t.done;
      return true;
    });

    list.innerHTML = '';
    document.getElementById('emptyState').style.display = filtered.length === 0 ? 'block' : 'none';

    filtered.forEach(function(t){
      var days = daysAgo(t.createdAt);
      var row = document.createElement('div');
      row.className = 'task';

      var check = document.createElement('button');
      check.className = 'check' + (t.done ? ' done' : '');
      check.setAttribute('aria-label', t.done ? 'Marcar como pendente' : 'Marcar como concluída');
      check.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><path d="M4 12L10 18L20 6" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      check.onclick = function(){ toggleTask(t); };

      var bodyDiv = document.createElement('div');
      bodyDiv.className = 'task-body';

      var textDiv = document.createElement('div');
      textDiv.className = 'task-text' + (t.done ? ' done' : '');
      textDiv.textContent = t.text;

      if (!t.done) {
        textDiv.title = 'Clique para editar';
        textDiv.style.cursor = 'pointer';
        textDiv.onclick = function() {
          var input = document.createElement('input');
          input.type = 'text';
          input.className = 'edit-input';
          input.value = t.text;
          
          var finishEdit = function() {
            var newVal = input.value.trim();
            if (newVal && newVal !== t.text) {
              tasksCollection().doc(t.id).update({ text: newVal });
            } else {
              render(); 
            }
          };

          input.onblur = finishEdit;
          input.onkeydown = function(e) {
            if (e.key === 'Enter') { input.blur(); }
            if (e.key === 'Escape') { render(); }
          };

          bodyDiv.replaceChild(input, textDiv);
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
        };
      }

      var badges = document.createElement('div');
      badges.className = 'badges';

      var catBadge = document.createElement('span');
      catBadge.className = 'badge';
      catBadge.textContent = t.cat;

      var urgBadge = document.createElement('span');
      urgBadge.className = 'badge urg-' + t.urg;
      urgBadge.textContent = urgLabels[t.urg];

      var ageBadge = document.createElement('span');
      ageBadge.className = 'badge age' + (!t.done && days >= 3 ? ' stale' : '');
      ageBadge.textContent = ageLabel(days);

      badges.appendChild(catBadge);
      badges.appendChild(urgBadge);
      badges.appendChild(ageBadge);
      if (t.important) {
        var impBadge = document.createElement('span');
        impBadge.className = 'badge important';
        impBadge.textContent = '★ Importante';
        badges.appendChild(impBadge);
      }
      bodyDiv.appendChild(textDiv);
      bodyDiv.appendChild(badges);

      var delBtn = document.createElement('button');
      delBtn.className = 'del-btn';
      delBtn.setAttribute('aria-label', 'Excluir tarefa');
      delBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0l-1 14a2 2 0 01-2 2H7a2 2 0 01-2-2L4 6h16z"/></svg>';
      delBtn.onclick = function(){ deleteTask(t); };

      row.appendChild(check);
      row.appendChild(bodyDiv);
      row.appendChild(delBtn);
      list.appendChild(row);
    });

    document.getElementById('statPend').textContent = tasks.filter(function(t){return !t.done;}).length + ' pendentes';
    document.getElementById('statDone').textContent = tasks.filter(function(t){return t.done;}).length + ' concluídas';

    renderMatrix();
  }

  function isUrgent(t){
    return t.urg === 'alta' || t.urg === 'media';
  }

  function buildQuadrantItem(t){
    var row = document.createElement('div');
    row.className = 'qtask';
    row.draggable = true;
    
    row.ondragstart = function(e){
      e.dataTransfer.setData('text/plain', t.id);
      setTimeout(function(){ row.classList.add('dragging'); }, 0);
    };
    row.ondragend = function(){
      row.classList.remove('dragging');
    };

    var check = document.createElement('button');
    check.className = 'check' + (t.done ? ' done' : '');
    check.setAttribute('aria-label', t.done ? 'Marcar como pendente' : 'Marcar como concluída');
    check.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><path d="M4 12L10 18L20 6" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    check.onclick = function(){ toggleTask(t); };

    var text = document.createElement('div');
    text.className = 'qtask-text';
    text.textContent = t.text;
    if (t.done) { 
      text.style.color = 'var(--muted)'; text.style.textDecoration = 'line-through'; 
    } else {
      text.title = 'Clique para editar';
      text.style.cursor = 'pointer';
      text.onclick = function() {
        var input = document.createElement('input');
        input.type = 'text';
        input.className = 'edit-input';
        input.value = t.text;
        
        var finishEdit = function() {
          var newVal = input.value.trim();
          if (newVal && newVal !== t.text) {
            tasksCollection().doc(t.id).update({ text: newVal });
          } else {
            renderMatrix(); 
          }
        };

        input.onblur = finishEdit;
        input.onkeydown = function(e) {
          if (e.key === 'Enter') { input.blur(); }
          if (e.key === 'Escape') { renderMatrix(); }
        };

        row.replaceChild(input, text);
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      };
    }

    var delBtn = document.createElement('button');
    delBtn.className = 'del-btn';
    delBtn.setAttribute('aria-label', 'Excluir tarefa');
    delBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0l-1 14a2 2 0 01-2 2H7a2 2 0 01-2-2L4 6h16z"/></svg>';
    delBtn.onclick = function(){ deleteTask(t); };

    row.appendChild(check);
    row.appendChild(text);
    row.appendChild(delBtn);
    return row;
  }

  function renderMatrix(){
    var pending = tasks.filter(function(t){ return !t.done; });
    var quadrants = {
      q1: pending.filter(function(t){ return isUrgent(t) && t.important; }),
      q2: pending.filter(function(t){ return !isUrgent(t) && t.important; }),
      q3: pending.filter(function(t){ return isUrgent(t) && !t.important; }),
      q4: pending.filter(function(t){ return !isUrgent(t) && !t.important; })
    };
    Object.keys(quadrants).forEach(function(key){
      var container = document.getElementById(key + 'List');
      container.innerHTML = '';
      if (quadrants[key].length === 0) {
        var empty = document.createElement('div');
        empty.className = 'qempty';
        empty.textContent = 'Nada aqui';
        container.appendChild(empty);
        return;
      }
      quadrants[key].forEach(function(t){
        container.appendChild(buildQuadrantItem(t));
      });
    });
  }

  document.getElementById('viewListBtn').onclick = function(){
    document.getElementById('listView').style.display = 'block';
    document.getElementById('matrixView').classList.remove('active');
    document.getElementById('viewListBtn').classList.add('active');
    document.getElementById('viewMatrixBtn').classList.remove('active');
  };
  document.getElementById('viewMatrixBtn').onclick = function(){
    document.getElementById('listView').style.display = 'none';
    document.getElementById('matrixView').classList.add('active');
    document.getElementById('viewMatrixBtn').classList.add('active');
    document.getElementById('viewListBtn').classList.remove('active');
  };

  function tasksCollection(){
    return db.collection('users').doc(auth.currentUser.uid).collection('tasks');
  }

  function addTask(){
    var input = document.getElementById('taskInput');
    var val = input.value.trim();
    if (!val) return;
    tasksCollection().add({
      text: val,
      cat: document.getElementById('catInput').value,
      urg: document.getElementById('urgInput').value,
      important: document.getElementById('impInput').checked,
      done: false,
      createdAt: Date.now()
    });
    input.value = '';
    document.getElementById('impInput').checked = false;
  }

  function toggleTask(t){
    tasksCollection().doc(t.id).update({ done: !t.done });
  }

  function deleteTask(t){
    tasksCollection().doc(t.id).delete();
  }

  document.getElementById('addBtn').onclick = addTask;
  document.getElementById('taskInput').addEventListener('keydown', function(e){
    if (e.key === 'Enter') addTask();
  });

  var tabs = document.querySelectorAll('.tab');
  tabs.forEach(function(btn){
    btn.onclick = function(){
      currentFilter = btn.getAttribute('data-filter');
      tabs.forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      render();
    };
  });

  document.querySelectorAll('.quadrant').forEach(function(quad){
    quad.ondragover = function(e){
      e.preventDefault(); 
      quad.classList.add('drag-over');
    };
    quad.ondragleave = function(e){
      quad.classList.remove('drag-over');
    };
    quad.ondrop = function(e){
      e.preventDefault();
      quad.classList.remove('drag-over');
      var taskId = e.dataTransfer.getData('text/plain');
      if (!taskId) return;
      
      var isQ1 = quad.classList.contains('q1');
      var isQ2 = quad.classList.contains('q2');
      var isQ3 = quad.classList.contains('q3');
      var isQ4 = quad.classList.contains('q4');

      var updates = {};
      if (isQ1) { updates.urg = 'alta'; updates.important = true; }
      else if (isQ2) { updates.urg = 'baixa'; updates.important = true; }
      else if (isQ3) { updates.urg = 'alta'; updates.important = false; }
      else if (isQ4) { updates.urg = 'baixa'; updates.important = false; }
      
      tasksCollection().doc(taskId).update(updates);
    };
  });

  setInterval(render, 60 * 60 * 1000);

  if (isConfigured) {
    auth.onAuthStateChanged(function(user){
      if (user) {
        authScreen.style.display = 'none';
        appScreen.style.display = 'block';
        if (unsubscribeTasks) unsubscribeTasks();
        unsubscribeTasks = tasksCollection().orderBy('createdAt', 'desc').onSnapshot(function(snap){
          tasks = snap.docs.map(function(doc){
            var data = doc.data();
            data.id = doc.id;
            return data;
          });
          render();
        });
      } else {
        authScreen.style.display = 'block';
        appScreen.style.display = 'none';
        if (unsubscribeTasks) { unsubscribeTasks(); unsubscribeTasks = null; }
        tasks = [];
      }
    });
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('sw.js').catch(function(){});
    });
  }

  var deferredPrompt = null;
  var installBanner = document.getElementById('installBanner');
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    deferredPrompt = e;
    installBanner.style.display = 'flex';
  });
  document.getElementById('installBtn').onclick = function(){
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function(){
      deferredPrompt = null;
      installBanner.style.display = 'none';
    });
  };
  window.addEventListener('appinstalled', function(){
    installBanner.style.display = 'none';
  });
})();