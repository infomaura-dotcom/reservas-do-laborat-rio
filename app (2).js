// Sistema de Reservas da Sala de Informática
// Funcionalidades JavaScript

class SistemaReservas {
    constructor() {
        this.reservas = [];
        this.init();
    }

    init() {
        this.carregarReservas();
        this.configurarEventos();
        this.configurarDataMinima();
        this.exibirReservas();
    }

    // Configuração de eventos
    configurarEventos() {
        // Formulário de nova reserva
        const form = document.getElementById('form-reserva');
        form.addEventListener('submit', (e) => this.adicionarReserva(e));

        // Botão consultar reservas
        const btnConsultar = document.getElementById('btn-consultar');
        btnConsultar.addEventListener('click', () => this.consultarReservas());

        // Botão excluir reservas antigas
        const btnExcluirAntigas = document.getElementById('btn-excluir-antigas');
        btnExcluirAntigas.addEventListener('click', () => this.confirmarExclusaoAntigas());

        // Botão gerar PDF
        const btnGerarPdf = document.getElementById('btn-gerar-pdf');
        btnGerarPdf.addEventListener('click', () => this.gerarRelatorioPDF());

        // Modal
        const modalClose = document.getElementById('modal-close');
        const modalCancelar = document.getElementById('modal-cancelar');
        const modalConfirmar = document.getElementById('modal-confirmar');
        
        modalClose.addEventListener('click', () => this.fecharModal());
        modalCancelar.addEventListener('click', () => this.fecharModal());
        modalConfirmar.addEventListener('click', () => this.executarAcaoModal());

        // Toast
        const toastClose = document.getElementById('toast-close');
        toastClose.addEventListener('click', () => this.fecharToast());

        // Fechar modal clicando fora
        const modal = document.getElementById('modal-confirmacao');
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.fecharModal();
            }
        });
    }

    // Configurar data mínima (hoje)
    configurarDataMinima() {
        const inputData = document.getElementById('data');
        const hoje = new Date().toISOString().split('T')[0];
        inputData.min = hoje;
    }

    // Carregar reservas do localStorage
    carregarReservas() {
        const reservasSalvas = localStorage.getItem('reservas-sala-informatica');
        if (reservasSalvas) {
            this.reservas = JSON.parse(reservasSalvas);
        }
    }

    // Salvar reservas no localStorage
    salvarReservas() {
        localStorage.setItem('reservas-sala-informatica', JSON.stringify(this.reservas));
    }

    // Adicionar nova reserva
    adicionarReserva(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const novaReserva = {
            id: Date.now(),
            professor: formData.get('professor').trim(),
            disciplina: formData.get('disciplina').trim(),
            data: formData.get('data'),
            horario: formData.get('horario'),
            turno: formData.get('turno'),
            timestamp: Date.now()
        };

        // Validar conflitos
        if (this.verificarConflito(novaReserva)) {
            this.mostrarToast('Já existe uma reserva para este horário, data e turno!', 'error');
            return;
        }

        // Adicionar reserva
        this.reservas.push(novaReserva);
        this.salvarReservas();
        this.exibirReservas();
        
        // Limpar formulário
        e.target.reset();
        this.configurarDataMinima();
        
        // Mostrar sucesso
        this.mostrarToast('Reserva registrada com sucesso!', 'success');
        
        // Scroll para as reservas
        setTimeout(() => {
            this.consultarReservas();
        }, 1000);
    }

    // Verificar conflito de horário
    verificarConflito(novaReserva) {
        return this.reservas.some(reserva => 
            reserva.data === novaReserva.data &&
            reserva.horario === novaReserva.horario &&
            reserva.turno === novaReserva.turno
        );
    }

    // Exibir reservas na tabela
    exibirReservas() {
        const tbody = document.getElementById('tbody-reservas');
        const tabela = document.getElementById('tabela-reservas');
        const emptyState = document.getElementById('empty-state');
        
        // Limpar tabela
        tbody.innerHTML = '';
        
        if (this.reservas.length === 0) {
            tabela.classList.add('hidden');
            emptyState.classList.remove('hidden');
            return;
        }
        
        tabela.classList.remove('hidden');
        emptyState.classList.add('hidden');
        
        // Ordenar reservas por data e horário
        const reservasOrdenadas = [...this.reservas].sort((a, b) => {
            if (a.data !== b.data) {
                return new Date(a.data) - new Date(b.data);
            }
            return this.compararHorarios(a.horario, b.horario);
        });
        
        reservasOrdenadas.forEach(reserva => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${this.escapeHtml(reserva.professor)}</td>
                <td>${this.escapeHtml(reserva.disciplina)}</td>
                <td>${this.formatarData(reserva.data)}</td>
                <td>${reserva.horario}</td>
                <td>${reserva.turno}</td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="sistemaReservas.confirmarExclusao(${reserva.id})">
                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3,6 5,6 21,6"/>
                            <path d="m19,6v14a2,2 0,0 1,-2,2H7a2,2 0,0 1,-2,-2V6m3,0V4a2,2 0,0 1,2,-2h4a2,2 0,0 1,2,2v2"/>
                            <line x1="10" y1="11" x2="10" y2="17"/>
                            <line x1="14" y1="11" x2="14" y2="17"/>
                        </svg>
                        Excluir
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Comparar horários para ordenação
    compararHorarios(horario1, horario2) {
        const ordem = {
            'Primeira aula': 1,
            'Segunda aula': 2,
            'Terceira aula': 3,
            'Quarta aula': 4,
            'Quinta aula': 5
        };
        return ordem[horario1] - ordem[horario2];
    }

    // Formatar data para exibição
    formatarData(data) {
        const date = new Date(data + 'T00:00:00');
        return date.toLocaleDateString('pt-BR');
    }

    // Escape HTML para segurança
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Consultar reservas (scroll suave)
    consultarReservas() {
        const secaoReservas = document.getElementById('reservas');
        secaoReservas.scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
    }

    // Confirmar exclusão individual
    confirmarExclusao(id) {
        const reserva = this.reservas.find(r => r.id === id);
        if (!reserva) return;
        
        this.acaoModal = () => this.excluirReserva(id);
        this.mostrarModal(
            'Confirmar Exclusão',
            `Tem certeza que deseja excluir a reserva de ${reserva.professor} para ${this.formatarData(reserva.data)}?`
        );
    }

    // Excluir reserva individual
    excluirReserva(id) {
        this.reservas = this.reservas.filter(r => r.id !== id);
        this.salvarReservas();
        this.exibirReservas();
        this.fecharModal();
        this.mostrarToast('Reserva excluída com sucesso!', 'success');
    }

    // Confirmar exclusão de reservas antigas
    confirmarExclusaoAntigas() {
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);
        
        const reservasAntigas = this.reservas.filter(reserva => {
            const dataReserva = new Date(reserva.data + 'T00:00:00');
            return dataReserva < hoje;
        });
        
        if (reservasAntigas.length === 0) {
            this.mostrarToast('Não há reservas antigas para excluir.', 'warning');
            return;
        }
        
        this.acaoModal = () => this.excluirReservasAntigas();
        this.mostrarModal(
            'Confirmar Exclusão de Reservas Antigas',
            `Foram encontradas ${reservasAntigas.length} reserva(s) antiga(s). Deseja excluí-las?`
        );
    }

    // Excluir reservas antigas
    excluirReservasAntigas() {
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0);
        
        const quantidadeAntes = this.reservas.length;
        this.reservas = this.reservas.filter(reserva => {
            const dataReserva = new Date(reserva.data + 'T00:00:00');
            return dataReserva >= hoje;
        });
        
        const quantidadeExcluida = quantidadeAntes - this.reservas.length;
        
        this.salvarReservas();
        this.exibirReservas();
        this.fecharModal();
        this.mostrarToast(`${quantidadeExcluida} reserva(s) antiga(s) excluída(s) com sucesso!`, 'success');
    }

    // Gerar relatório PDF
    gerarRelatorioPDF() {
        if (this.reservas.length === 0) {
            this.mostrarToast('Não há reservas para gerar o relatório.', 'warning');
            return;
        }

        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            
            // Configurações
            const pageWidth = doc.internal.pageSize.width;
            const margin = 20;
            let yPosition = margin;
            
            // Título
            doc.setFontSize(18);
            doc.setFont(undefined, 'bold');
            doc.text('Relatório de Reservas da Sala de Informática', pageWidth / 2, yPosition, { align: 'center' });
            yPosition += 15;
            
            // Data de geração
            doc.setFontSize(10);
            doc.setFont(undefined, 'normal');
            const dataGeracao = new Date().toLocaleString('pt-BR');
            doc.text(`Gerado em: ${dataGeracao}`, pageWidth / 2, yPosition, { align: 'center' });
            yPosition += 20;
            
            // Ordenar reservas
            const reservasOrdenadas = [...this.reservas].sort((a, b) => {
                if (a.data !== b.data) {
                    return new Date(a.data) - new Date(b.data);
                }
                return this.compararHorarios(a.horario, b.horario);
            });
            
            // Cabeçalho da tabela
            doc.setFontSize(12);
            doc.setFont(undefined, 'bold');
            const colunas = ['Professor', 'Disciplina', 'Data', 'Horário', 'Turno'];
            const larguraColunas = [40, 40, 25, 30, 25];
            let xPosition = margin;
            
            colunas.forEach((coluna, index) => {
                doc.text(coluna, xPosition, yPosition);
                xPosition += larguraColunas[index];
            });
            yPosition += 10;
            
            // Linha separadora
            doc.line(margin, yPosition - 5, pageWidth - margin, yPosition - 5);
            
            // Dados das reservas
            doc.setFont(undefined, 'normal');
            doc.setFontSize(10);
            
            reservasOrdenadas.forEach(reserva => {
                if (yPosition > 270) { // Nova página se necessário
                    doc.addPage();
                    yPosition = margin;
                }
                
                xPosition = margin;
                const dados = [
                    reserva.professor,
                    reserva.disciplina,
                    this.formatarData(reserva.data),
                    reserva.horario,
                    reserva.turno
                ];
                
                dados.forEach((dado, index) => {
                    // Quebrar texto se muito longo
                    const texto = doc.splitTextToSize(dado, larguraColunas[index] - 2);
                    doc.text(texto, xPosition, yPosition);
                    xPosition += larguraColunas[index];
                });
                
                yPosition += 8;
            });
            
            // Rodapé
            const totalReservas = this.reservas.length;
            yPosition += 10;
            doc.setFont(undefined, 'bold');
            doc.text(`Total de reservas: ${totalReservas}`, margin, yPosition);
            
            // Salvar PDF
            const nomeArquivo = `reservas-sala-informatica-${new Date().toISOString().split('T')[0]}.pdf`;
            doc.save(nomeArquivo);
            
            this.mostrarToast('Relatório PDF gerado com sucesso!', 'success');
            
        } catch (error) {
            console.error('Erro ao gerar PDF:', error);
            this.mostrarToast('Erro ao gerar o relatório PDF. Tente novamente.', 'error');
        }
    }

    // Mostrar modal
    mostrarModal(titulo, mensagem) {
        const modal = document.getElementById('modal-confirmacao');
        const modalTitle = document.querySelector('.modal-title');
        const modalMessage = document.getElementById('modal-message');
        
        modalTitle.textContent = titulo;
        modalMessage.textContent = mensagem;
        modal.classList.add('show');
    }

    // Fechar modal
    fecharModal() {
        const modal = document.getElementById('modal-confirmacao');
        modal.classList.remove('show');
        this.acaoModal = null;
    }

    // Executar ação do modal
    executarAcaoModal() {
        if (this.acaoModal) {
            this.acaoModal();
        }
    }

    // Mostrar toast
    mostrarToast(mensagem, tipo = 'success') {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toast-message');
        
        toastMessage.textContent = mensagem;
        toast.className = `toast show ${tipo}`;
        
        // Auto-fechar após 5 segundos
        setTimeout(() => {
            this.fecharToast();
        }, 5000);
    }

    // Fechar toast
    fecharToast() {
        const toast = document.getElementById('toast');
        toast.classList.remove('show');
    }
}

// Inicializar sistema quando a página carregar
let sistemaReservas;

document.addEventListener('DOMContentLoaded', () => {
    sistemaReservas = new SistemaReservas();
});

// Função global para compatibilidade com onclick
window.sistemaReservas = {
    confirmarExclusao: (id) => sistemaReservas.confirmarExclusao(id)
};

