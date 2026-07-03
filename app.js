// Estado da Aplicação (Carrega do localStorage ou inicia vazio)
let materias = JSON.parse(localStorage.getItem('materias')) || [];
let tarefas = JSON.parse(localStorage.getItem('tarefas')) || [];

// Estado do Timer de Foco
let timerIntervalo = null;
let timerTempoRestante = 25 * 60; // 25 minutos padrão Pomodoro
let idTarefaEmFoco = null;

// Elementos do DOM - Matérias
const formMateria = document.getElementById('form-materia');
const inputMateriaNome = document.getElementById('materia-nome');
const inputMateriaId = document.getElementById('materia-id');
const btnSalvarMateria = document.getElementById('btn-salvar-materia');
const btnCancelarMateria = document.getElementById('btn-cancelar-materia');
const listaMaterias = document.getElementById('lista-materias');
const selectMateriaTarefa = document.getElementById('tarefa-materia');
const buscaMateriaInput = document.getElementById('busca-materia'); // NOVO

// Elementos do DOM - Tarefas
const formTarefa = document.getElementById('form-tarefa');
const inputTarefaTitulo = document.getElementById('tarefa-titulo');
const inputTarefaMateria = document.getElementById('tarefa-materia');
const inputTarefaObservacao = document.getElementById('tarefa-observacao');
const inputTarefaId = document.getElementById('tarefa-id');
const btnSalvarTarefa = document.getElementById('btn-salvar-tarefa');
const btnCancelarTarefa = document.getElementById('btn-cancelar-tarefa');
const listaTarefas = document.getElementById('lista-tarefas');
const buscaTarefaInput = document.getElementById('busca-tarefa'); // NOVO

// Elementos do DOM - Dashboard de Progresso
const totalPendentesElement = document.getElementById('total-pendentes');
const totalConcluidasElement = document.getElementById('total-concluidas');
const progressBar = document.getElementById('progress-bar');

// Elementos do DOM - Timer
const timerDisplay = document.getElementById('timer-display');
const timerTaskInfo = document.getElementById('timer-task-info');
const btnTimerToggle = document.getElementById('btn-timer-toggle');
const btnTimerReset = document.getElementById('btn-timer-reset');

// --- OPERAÇÕES DO BANCO (localStorage) ---
function salvarDados() {
    localStorage.setItem('materias', JSON.stringify(materias));
    localStorage.setItem('tarefas', JSON.stringify(tarefas));
    render();
}

// Escutadores para Filtros em Tempo Real (NOVO)
buscaMateriaInput.addEventListener('input', render);
buscaTarefaInput.addEventListener('input', render);

// --- CRUD: MATÉRIAS ---
formMateria.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = inputMateriaId.value;
    const nome = inputMateriaNome.value.trim();

    if (id) {
        materias = materias.map(m => m.id === id ? { ...m, nome } : m);
    } else {
        const novaMateria = {
            id: Date.now().toString(),
            nome: nome
        };
        materias.push(novaMateria);
    }
    
    resetFormMateria();
    salvarDados();
});

function deletarMateria(id) {
    if (tarefas.some(t => t.materiaId === id)) {
        alert("Não é possível remover esta matéria pois ela possui tarefas vinculadas!");
        return;
    }
    materias = materias.filter(m => m.id !== id);
    salvarDados();
}

function iniciarEdicaoMateria(id) {
    const materia = materias.find(m => m.id === id);
    if (materia) {
        inputMateriaId.value = materia.id;
        inputMateriaNome.value = materia.nome;
        btnSalvarMateria.textContent = "Atualizar Matéria";
        btnCancelarMateria.classList.remove('hidden');
    }
}

function resetFormMateria() {
    inputMateriaId.value = '';
    formMateria.reset();
    btnSalvarMateria.textContent = "Adicionar Matéria";
    btnCancelarMateria.classList.add('hidden');
}

btnCancelarMateria.addEventListener('click', resetFormMateria);

// --- CRUD: TAREFAS ---
formTarefa.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = inputTarefaId.value;
    const titulo = inputTarefaTitulo.value.trim();
    const materiaId = inputTarefaMateria.value;
    const observacao = inputTarefaObservacao.value.trim();

    if (id) {
        tarefas = tarefas.map(t => t.id === id ? { ...t, titulo, materiaId, observacao } : t);
    } else {
        const novaTarefa = {
            id: Date.now().toString(),
            titulo: titulo,
            materiaId: materiaId,
            observacao: observacao,
            concluida: false
        };
        tarefas.push(novaTarefa);
    }

    resetFormTarefa();
    salvarDados();
});

function deletarTarefa(id) {
    if (idTarefaEmFoco === id) {
        resetarTimer();
    }
    tarefas = tarefas.filter(t => t.id !== id);
    salvarDados();
}

function alternarConclusaoTarefa(id) {
    tarefas = tarefas.map(t => t.id === id ? { ...t, concluida: !t.concluida } : t);
    salvarDados();
}

function iniciarEdicaoTarefa(id) {
    const tarefa = tarefas.find(t => t.id === id);
    if (tarefa) {
        inputTarefaId.value = tarefa.id;
        inputTarefaTitulo.value = tarefa.titulo;
        inputTarefaMateria.value = tarefa.materiaId;
        inputTarefaObservacao.value = tarefa.observacao || '';
        btnSalvarTarefa.textContent = "Atualizar Tarefa";
        btnCancelarTarefa.classList.remove('hidden');
    }
}

function resetFormTarefa() {
    inputTarefaId.value = '';
    formTarefa.reset();
    btnSalvarTarefa.textContent = "Adicionar Tarefa";
    btnCancelarTarefa.classList.add('hidden');
}

btnCancelarTarefa.addEventListener('click', resetFormTarefa);

// --- MECANISMO DO TIMER DE FOCO ---
function selecionarParaFoco(id) {
    const tarefa = tarefas.find(t => t.id === id);
    if (!tarefa) return;

    if (timerIntervalo) {
        clearInterval(timerIntervalo);
        timerIntervalo = null;
        btnTimerToggle.textContent = "Iniciar";
    }

    idTarefaEmFoco = id;
    timerTempoRestante = 25 * 60;
    timerTaskInfo.textContent = `Focando em: ${tarefa.titulo}`;
    
    btnTimerToggle.disabled = false;
    btnTimerReset.disabled = false;
    
    atualizarDisplayTimer();
}

function atualizarDisplayTimer() {
    const minutos = Math.floor(timerTempoRestante / 60).toString().padStart(2, '0');
    const segundos = (timerTempoRestante % 60).toString().padStart(2, '0');
    timerDisplay.textContent = `${minutos}:${segundos}`;
}

function alternarTimer() {
    if (timerIntervalo) {
        clearInterval(timerIntervalo);
        timerIntervalo = null;
        btnTimerToggle.textContent = "Retomar";
    } else {
        btnTimerToggle.textContent = "Pausar";
        timerIntervalo = setInterval(() => {
            if (timerTempoRestante > 0) {
                timerTempoRestante--;
                atualizarDisplayTimer();
            } else {
                clearInterval(timerIntervalo);
                timerIntervalo = null;
                alert("Excelente trabalho! Hora de uma pequena pausa.");
                resetarTimer();
            }
        }, 1000);
    }
}

function resetarTimer() {
    clearInterval(timerIntervalo);
    timerIntervalo = null;
    timerTempoRestante = 25 * 60;
    idTarefaEmFoco = null;
    timerTaskInfo.textContent = "Nenhuma tarefa em foco";
    btnTimerToggle.textContent = "Iniciar";
    btnTimerToggle.disabled = true;
    btnTimerReset.disabled = true;
    atualizarDisplayTimer();
}

btnTimerToggle.addEventListener('click', alternarTimer);
btnTimerReset.addEventListener('click', resetarTimer);

// --- RENDERIZAÇÃO DA INTERFACE (READ com FILTROS) ---
function render() {
    // Termos de busca digitados pelo usuário
    const buscaMateria = buscaMateriaInput.value.toLowerCase().trim();
    const buscaTarefa = buscaTarefaInput.value.toLowerCase().trim();

    // 1. Matérias no DOM (Filtradas)
    listaMaterias.innerHTML = '';
    const materiasFiltradas = materias.filter(m => m.nome.toLowerCase().includes(buscaMateria));

    if (materiasFiltradas.length === 0) {
        listaMaterias.innerHTML = '<li style="color: var(--text-muted); font-style: italic;">Nenhuma matéria encontrada.</li>';
    } else {
        materiasFiltradas.forEach(materia => {
            const li = document.createElement('li');
            li.innerHTML = `
                <span style="font-weight: 600;">${materia.nome}</span>
                <div class="item-actions">
                    <button class="action-btn edit-btn" onclick="iniciarEdicaoMateria('${materia.id}')">Editar</button>
                    <button class="action-btn delete-btn" onclick="deletarMateria('${materia.id}')">Excluir</button>
                </div>
            `;
            listaMaterias.appendChild(li);
        });
    }

    // 2. Dropdown select de matérias (Sempre mostra todas para criação)
    const valorSelecionado = selectMateriaTarefa.value;
    selectMateriaTarefa.innerHTML = '<option value="">Selecione uma matéria...</option>';
    materias.forEach(materia => {
        const option = document.createElement('option');
        option.value = materia.id;
        option.textContent = materia.nome;
        selectMateriaTarefa.appendChild(option);
    });
    selectMateriaTarefa.value = valorSelecionado;

    // 3. Lista de Tarefas no DOM (Filtradas por Título da Tarefa OU Nome da Matéria)
    listaTarefas.innerHTML = '';
    
    const tarefasFiltradas = tarefas.filter(tarefa => {
        const materiaCorrespondente = materias.find(m => m.id === tarefa.materiaId);
        const nomeMateria = materiaCorrespondente ? materiaCorrespondente.nome.toLowerCase() : 'sem matéria';
        const tituloTarefa = tarefa.titulo.toLowerCase();
        
        return tituloTarefa.includes(buscaTarefa) || nomeMateria.includes(buscaTarefa);
    });

    if (tarefasFiltradas.length === 0) {
        listaTarefas.innerHTML = '<li style="color: var(--text-muted); font-style: italic;">Nenhuma tarefa encontrada.</li>';
    } else {
        tarefasFiltradas.forEach(tarefa => {
            const materiaCorrespondente = materias.find(m => m.id === tarefa.materiaId);
            const nomeMateria = materiaCorrespondente ? materiaCorrespondente.nome : 'Sem matéria';
            
            const li = document.createElement('li');
            if (tarefa.concluida) li.classList.add('concluida');

            const htmlObservacao = tarefa.observacao 
                ? `<div class="task-desc">${tarefa.observacao}</div>` 
                : '';

            li.innerHTML = `
                <div class="task-content">
                    <div class="task-title-row">
                        <span class="badge">${nomeMateria}</span>
                        <span style="font-weight: 500;">${tarefa.titulo}</span>
                    </div>
                    ${htmlObservacao}
                </div>
                <div class="item-actions">
                    <button class="action-btn focus-btn" onclick="selecionarParaFoco('${tarefa.id}')" ${tarefa.concluida ? 'disabled' : ''}>Focar</button>
                    <button class="action-btn check-btn" onclick="alternarConclusaoTarefa('${tarefa.id}')">
                        ${tarefa.concluida ? 'Refazer' : 'Concluir'}
                    </button>
                    <button class="action-btn edit-btn" onclick="iniciarEdicaoTarefa('${tarefa.id}')">Editar</button>
                    <button class="action-btn delete-btn" onclick="deletarTarefa('${tarefa.id}')">Excluir</button>
                </div>
            `;
            listaTarefas.appendChild(li);
        });
    }

    // Se a tarefa atual sob foco sumir ou for concluída, limpa o timer
    if (idTarefaEmFoco) {
        const tarefaFoco = tarefas.find(t => t.id === idTarefaEmFoco);
        if (!tarefaFoco || tarefaFoco.concluida) {
            resetarTimer();
        }
    }

    // 4. Métrica dos Contadores e Barra de Progresso (Calculado sobre o total absoluto do banco)
    const totalTarefas = tarefas.length;
    const concluidas = tarefas.filter(t => t.concluida).length;
    const pendentes = totalTarefas - concluidas;

    totalPendentesElement.textContent = pendentes;
    totalConcluidasElement.textContent = concluidas;

    const porcentagem = totalTarefas > 0 ? Math.round((concluidas / totalTarefas) * 100) : 0;
    
    progressBar.style.width = `${porcentagem}%`;
    progressBar.textContent = `${porcentagem}%`;
}

// Inicializa a aplicação no primeiro carregamento
render();