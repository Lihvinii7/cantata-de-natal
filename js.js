document.addEventListener("DOMContentLoaded", function () {
    const SUPABASE_URL = "https://uqufwzvdtriniiboidas.supabase.co";
    const SUPABASE_ANON_KEY = "sb_publishable_6-u4Tr3cMa9g9J_ASicUOQ_nVDpo4NV";
    const TABELA = "beneficiarios_cantata";

    if (!window.supabase || typeof window.supabase.createClient !== "function") {
        console.error("SDK do Supabase não carregado.");
        return;
    }

    const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // Elementos de autenticação
    const telaLoginAdmin = document.getElementById("telaLoginAdmin");
    const appPrincipal = document.getElementById("appPrincipal");
    const formLoginAdmin = document.getElementById("formLoginAdmin");
    const loginEmail = document.getElementById("loginEmail");
    const loginSenha = document.getElementById("loginSenha");
    const erroLoginMsg = document.getElementById("erroLoginMsg");
    const btnEntrarAdmin = document.getElementById("btnEntrarAdmin");
    const btnSairAdmin = document.getElementById("btnSairAdmin");

    // Elementos do sistema
    const tabelaFichas = document.getElementById("tabelaFichas");
    const campoBusca = document.getElementById("campoBusca");
    const filtroStatus = document.getElementById("filtroStatus");

    const modalFormulario = document.getElementById("modalFormulario");
    const tituloModalForm = document.getElementById("tituloModalForm");
    const formFicha = document.getElementById("formFicha");
    const fichaIdInput = document.getElementById("fichaId");
    const btnNovaFicha = document.getElementById("btnNovaFicha");
    const fecharForm = document.getElementById("fecharForm");
    const cancelarForm = document.getElementById("cancelarForm");
    const btnSalvarFicha = document.getElementById("btnSalvarFicha");

    const listaFamiliares = document.getElementById("listaFamiliares");
    const btnAddFamiliar = document.getElementById("btnAddFamiliar");

    const modalVisualizar = document.getElementById("modalVisualizarFicha");
    const fecharVisualizacao = document.getElementById("fecharVisualizacao");
    const btnImprimirFicha = document.getElementById("btnImprimirFicha");
    const areaImpressao = document.getElementById("areaImpressaoFicha");

    const inputDataNasc = document.getElementById("inputDataNasc");
    const inputIdade = document.getElementById("inputIdade");

    function atualizarEstadoAuth(session) {
        if (session && session.user) {
            telaLoginAdmin.style.display = "none";
            appPrincipal.style.display = "block";
            carregarTabela();
        } else {
            appPrincipal.style.display = "none";
            telaLoginAdmin.style.display = "flex";
            tabelaFichas.innerHTML = "";
        }
    }

    formLoginAdmin.addEventListener("submit", async function (e) {
        e.preventDefault();
        erroLoginMsg.textContent = "";
        btnEntrarAdmin.disabled = true;
        const txtOrig = btnEntrarAdmin.innerHTML;
        btnEntrarAdmin.textContent = "Verificando...";

        try {
            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email: loginEmail.value.trim(),
                password: loginSenha.value
            });
            if (error) throw new Error("E-mail ou senha inválidos.");
            atualizarEstadoAuth(data.session);
        } catch (err) {
            erroLoginMsg.textContent = err.message;
        } finally {
            btnEntrarAdmin.disabled = false;
            btnEntrarAdmin.innerHTML = txtOrig;
        }
    });

    btnSairAdmin.addEventListener("click", async function () {
        await supabaseClient.auth.signOut();
        atualizarEstadoAuth(null);
    });

    inputDataNasc.addEventListener("change", function () {
        if (!this.value) return;
        const nasc = new Date(this.value + "T00:00:00");
        const hoje = new Date();
        let idade = hoje.getFullYear() - nasc.getFullYear();
        const m = hoje.getMonth() - nasc.getMonth();
        if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) {
            idade--;
        }
        if (idade >= 0) inputIdade.value = idade;
    });

    function adicionarLinhaFamiliar(dadosFam = {}) {
        const total = listaFamiliares.querySelectorAll(".linha-familiar").length;
        if (total >= 13) {
            alert("O limite da ficha é de 13 pessoas residentes na mesma casa.");
            return;
        }
        const div = document.createElement("div");
        div.className = "linha-familiar";
        div.innerHTML = `
            <input type="text" placeholder="Nome completo" data-fam="nome" value="${dadosFam.nome || ""}">
            <input type="date" title="Data de Nascimento" data-fam="nasc" value="${dadosFam.nasc || ""}">
            <input type="text" placeholder="Parentesco" data-fam="parentesco" value="${dadosFam.parentesco || ""}">
            <input type="text" placeholder="Ocupação" data-fam="ocupacao" value="${dadosFam.ocupacao || ""}">
            <input type="text" placeholder="Escolaridade" data-fam="escolaridade" value="${dadosFam.escolaridade || ""}">
            <button type="button" class="btn-cinza" title="Remover" onclick="this.parentElement.remove()">×</button>
        `;
        listaFamiliares.appendChild(div);
    }

    btnAddFamiliar.addEventListener("click", () => adicionarLinhaFamiliar());

    function abrirModalCriar() {
        formFicha.reset();
        fichaIdInput.value = "";
        tituloModalForm.textContent = "Nova Ficha de Beneficiário (2026)";
        btnSalvarFicha.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar Ficha';
        listaFamiliares.innerHTML = "";
        adicionarLinhaFamiliar();
        modalFormulario.classList.add("aberto");
    }

    async function buscarFichaPorId(id) {
        const { data, error } = await supabaseClient
            .from(TABELA)
            .select("*")
            .eq("id", id)
            .single();

        if (error) throw new Error(error.message || "Erro ao carregar ficha.");
        return data;
    }

    async function abrirModalEditar(id) {
        try {
            const registro = await buscarFichaPorId(id);
            const d = registro.dados_ficha || {};

            formFicha.reset();
            fichaIdInput.value = registro.id;
            tituloModalForm.textContent = `Editar Ficha Nº ${registro.cadastro_numero || registro.id}`;
            btnSalvarFicha.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Salvar Alterações';

            formFicha.querySelectorAll("input[name], select[name], textarea[name]").forEach(el => {
                const nomeCampo = el.name;
                if (el.type === "checkbox") {
                    const listaMarcados = Array.isArray(d[nomeCampo]) ? d[nomeCampo] : [];
                    el.checked = listaMarcados.includes(el.value);
                } else if (d[nomeCampo] !== undefined && d[nomeCampo] !== null) {
                    el.value = d[nomeCampo];
                } else if (registro[nomeCampo] !== undefined && registro[nomeCampo] !== null) {
                    el.value = registro[nomeCampo];
                }
            });

            listaFamiliares.innerHTML = "";
            const familiares = Array.isArray(d.familiares) ? d.familiares : [];
            if (familiares.length > 0) {
                familiares.forEach(f => adicionarLinhaFamiliar(f));
            } else {
                adicionarLinhaFamiliar();
            }

            modalFormulario.classList.add("aberto");
        } catch (err) {
            console.error(err);
            alert(err.message);
        }
    }

    function fecharModalForm() {
        modalFormulario.classList.remove("aberto");
        fichaIdInput.value = "";
    }

    btnNovaFicha.addEventListener("click", abrirModalCriar);
    fecharForm.addEventListener("click", fecharModalForm);
    cancelarForm.addEventListener("click", fecharModalForm);

    modalFormulario.addEventListener("click", (e) => {
        if (e.target === modalFormulario) fecharModalForm();
    });

    fecharVisualizacao.addEventListener("click", () => {
        modalVisualizar.classList.remove("aberto");
    });

    modalVisualizar.addEventListener("click", (e) => {
        if (e.target === modalVisualizar) modalVisualizar.classList.remove("aberto");
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            fecharModalForm();
            modalVisualizar.classList.remove("aberto");
        }
    });

    btnImprimirFicha.addEventListener("click", () => {
        window.print();
    });

    function fmtData(d) {
        if (!d) return "";
        const p = String(d).split("-");
        return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
    }

    function marcarOpcao(valorAtual, opcoes) {
        return opcoes
            .map(op => `(${valorAtual === op ? " <strong>X</strong> " : "   "}) ${op}`)
            .join("    ");
    }

    function marcarMultiplas(listaValores, opcoes) {
        const arr = Array.isArray(listaValores) ? listaValores : [];
        return opcoes
            .map(op => `(${arr.includes(op) ? " <strong>X</strong> " : "   "}) ${op}`)
            .join("    ");
    }

    function renderizarModeloFicha(registro) {
        const d = registro.dados_ficha || {};
        const numCadastro = registro.cadastro_numero || d.cadastro_numero || "____";
        const familiares = Array.isArray(d.familiares) ? d.familiares : [];

        let linhasTabelaFamilia = "";
        for (let i = 0; i < 13; i++) {
            const f = familiares[i] || {};
            const num = String(i + 1).padStart(2, "0");
            linhasTabelaFamilia += `
                <tr>
                    <td style="text-align:center;">${num}</td>
                    <td>${f.nome || ""}</td>
                    <td>${fmtData(f.nasc)}</td>
                    <td>${f.parentesco || ""}</td>
                    <td>${f.ocupacao || ""}</td>
                    <td>${f.escolaridade || ""}</td>
                </tr>
            `;
        }

        const dataFichaPartes = (d.data_ficha || "").split("-");
        const dia = dataFichaPartes[2] || "____";
        const mes = dataFichaPartes[1] || "________";
        const ano = dataFichaPartes[0] || "2026";

        areaImpressao.innerHTML = `
            <div class="pagina-ficha">
                <div class="ficha-cabecalho">
                    <div class="ficha-logo-box">
                        <img src="logo-adra.png" alt="Logo ADRA" class="ficha-logo-img">
                        <strong style="font-size:8pt;">ADRA / ASA</strong>
                    </div>
                    <div class="ficha-cabecalho-centro">
                        <h3>SERVIÇO DE CONVIVÊNCIA E FORTALECIMENTO DE VÍNCULOS</h3>
                        <h4>CADASTRO DE BENEFICIÁRIOS</h4>
                        <p>Associação Leste Pernambucana — Estrada de Belém, 885 Campo Grande Recife</p>
                        <p>CEP: 52040-000 | Fone: (081) 2125-2400</p>
                    </div>
                    <div class="ficha-box-cadastro">
                        Cadastro nº<br>
                        <span style="font-size:12pt;">${numCadastro}</span><br>
                        2026
                    </div>
                </div>

                <div class="ficha-secao-titulo">I. Identificação:</div>
                <div class="ficha-linha">
                    <div class="ficha-campo" style="flex:2;"><strong>Nome:</strong> ${d.nome || ""}</div>
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo" style="flex:2;"><strong>Endereço:</strong> ${d.endereco || ""}</div>
                    <div class="ficha-campo"><strong>Bairro:</strong> ${d.bairro || ""}</div>
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo"><strong>Cidade:</strong> ${d.cidade || ""}</div>
                    <div class="ficha-campo"><strong>Ponto de ref.:</strong> ${d.ponto_ref || ""}</div>
                    <div class="ficha-campo"><strong>Fone:</strong> ${d.telefone || ""}</div>
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo"><strong>Data de Nascimento:</strong> ${fmtData(d.data_nascimento)}</div>
                    <div class="ficha-campo" style="max-width:110px;"><strong>Idade:</strong> ${d.idade || ""}</div>
                    <div class="ficha-campo"><strong>Naturalidade:</strong> ${d.naturalidade || ""}</div>
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo"><strong>Identidade:</strong> ${d.identidade || ""}</div>
                    <div class="ficha-campo"><strong>CPF:</strong> ${d.cpf || ""}</div>
                </div>
                <div class="ficha-opcoes">
                    <strong>Estado Civil:</strong>
                    ${marcarOpcao(d.estado_civil, ["Solteiro", "Casado", "União estável", "Divorciado", "Separado", "Viúvo", "Desquitado judicialmente", "Outro"])}
                </div>
                <div class="ficha-opcoes">
                    <strong>Escolaridade:</strong>
                    ${marcarOpcao(d.escolaridade, ["Ensino Fundamental", "Ensino Médio", "Técnico", "Superior"])}
                     | 
                    ${marcarOpcao(d.situacao_escolar, ["Concluído", "Estudando", "Abandono"])}
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo" style="max-width:160px;"><strong>Série:</strong> ${d.serie || ""}</div>
                    <div class="ficha-campo"><strong>Escola:</strong> ${d.escola || ""}</div>
                </div>

                <div class="ficha-secao-titulo">II. Emprego e Renda:</div>
                <div class="ficha-opcoes">
                    <strong>Situação:</strong>
                    ${marcarOpcao(d.situacao_trabalho, ["Empregado", "Desempregado", "Aposentado"])}
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo">
                        <strong>CTPS assinada?</strong> ${marcarOpcao(d.ctps_assinada, ["Sim", "Não"])}
                    </div>
                    <div class="ficha-campo">
                        <strong>Renda Familiar Mensal:</strong> R$ ${d.renda_familiar || ""}
                    </div>
                </div>
                <div class="ficha-opcoes">
                    <strong>Tipo de Emprego:</strong>
                    ${marcarOpcao(d.tipo_emprego, ["Setor Público", "Setor Privado", "Serviços Temporários", "Trabalho Doméstico", "Informal", "Autônomo sem previdência social", "Trabalhador Rural", "Biscateiro", "Outro"])}
                    ${d.tipo_emprego_outro ? `(${d.tipo_emprego_outro})` : ""}
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo"><strong>Quem provê o sustento da família:</strong> ${d.provedor_familia || ""}</div>
                    <div class="ficha-campo"><strong>Onde trabalha:</strong> ${d.onde_trabalha || ""}</div>
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo">
                        <strong>Alguém recebe benefícios do governo? (Especificar quem):</strong> ${d.quem_recebe_beneficio || ""}
                    </div>
                </div>
                <div class="ficha-opcoes">
                    ${marcarMultiplas(d.beneficios, ["Bolsa Família", "PETI", "BPC", "Aposentadoria", "Outros"])}
                       <strong>Valor total do benefício recebido:</strong> R$ ${d.valor_beneficio || ""}
                </div>

                <div class="ficha-secao-titulo">III. Aspectos Familiares (Pessoas que residem na mesma casa):</div>
                <table class="ficha-tabela">
                    <thead>
                        <tr>
                            <th style="width:36px;">Nº</th>
                            <th>Nome</th>
                            <th style="width:95px;">Data Nasc.</th>
                            <th style="width:105px;">Parentesco</th>
                            <th style="width:110px;">Ocupação</th>
                            <th style="width:110px;">Escolaridade</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${linhasTabelaFamilia}
                    </tbody>
                </table>
            </div>

            <div class="pagina-ficha">
                <div class="ficha-secao-titulo">Composição do Grupo Familiar (Continuação)</div>
                <div class="ficha-linha">
                    <div class="ficha-campo">
                        <strong>Nº de crianças e adolescentes que estudam:</strong> ${d.qtd_criancas_estudam || ""}
                    </div>
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo">
                        <strong>Existe algum portador de necessidades especiais na família?</strong>
                        ${marcarOpcao(d.tem_pcd, ["Sim", "Não"])}
                    </div>
                    <div class="ficha-campo"><strong>Quem?</strong> ${d.pcd_quem || ""}</div>
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo"><strong>Qual a deficiência?</strong> ${d.pcd_qual || ""}</div>
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo">
                        <strong>Participa de algum tratamento?</strong>
                        ${marcarOpcao(d.pcd_tratamento, ["Sim", "Não"])}
                    </div>
                    <div class="ficha-campo"><strong>Local:</strong> ${d.pcd_local || ""}</div>
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo"><strong>Dependência química — Qual?</strong> ${d.dependencia_qual || ""}</div>
                    <div class="ficha-campo"><strong>Membro da família?</strong> ${d.dependencia_membro || ""}</div>
                </div>

                <div class="ficha-secao-titulo">IV. Características do Domicílio Familiar:</div>
                <div class="ficha-opcoes">
                    <strong>Condições de Moradia:</strong>
                    ${marcarOpcao(d.moradia, ["Casa Própria", "Alugada", "Cedida", "Financiada", "Outros"])}
                    ${d.moradia_outros ? `(${d.moradia_outros})` : ""}
                </div>
                <div class="ficha-opcoes">
                    <strong>Saneamento Básico:</strong>
                    ${marcarOpcao(d.saneamento, ["Rede de esgoto público", "Fossa doméstica", "Nenhum"])}
                </div>
                <div class="ficha-opcoes">
                    <strong>Abastecimento de Água:</strong>
                    ${marcarOpcao(d.agua, ["Rede Pública", "Poço clandestino", "Nenhum"])}
                </div>
                <div class="ficha-opcoes">
                    <strong>Iluminação Elétrica:</strong>
                    ${marcarOpcao(d.energia, ["Medidor Instalado", "Sem Medidor", "Outro"])}
                </div>
                <div class="ficha-opcoes">
                    <strong>Tipo de Construção:</strong>
                    ${marcarOpcao(d.construcao, ["Palafita", "Alvenaria", "Madeira", "Taipa", "Outros"])}
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo">
                        <strong>Quantidade de Cômodos:</strong> ${d.comodos_total || "___"}  | 
                        (${d.comodos_quartos || " "}) Quartos  
                        (${d.comodos_sala || " "}) Sala  
                        (${d.comodos_cozinha || " "}) Cozinha  
                        (${d.comodos_banheiro || " "}) Banheiro  
                        (${d.comodos_quintal || " "}) Quintal
                    </div>
                </div>
                <div class="ficha-opcoes">
                    <strong>Eletrodomésticos:</strong>
                    ${marcarMultiplas(d.eletros, ["TV", "Microondas", "Geladeira", "Maq. Lavar", "Computador"])}
                    ${d.eletros_detalhes ? `  <strong>Obs./Pol.:</strong> ${d.eletros_detalhes}` : ""}
                </div>

                <div class="ficha-secao-titulo">V. Solicitação</div>
                <div class="ficha-caixa-texto">${d.solicitacao || ""}</div>

                <div class="ficha-secao-titulo">VI. Justificativa</div>
                <div class="ficha-caixa-texto">${d.justificativa || ""}</div>

                <div style="text-align:right; margin-top:10px;">
                    <strong>Local e Data:</strong> ${d.local_assinatura || "Recife"}, ${dia} de ${mes} de ${ano}
                </div>

                <div class="ficha-assinaturas">
                    <div class="linha-ass">Assinatura do Solicitante</div>
                    <div class="linha-ass">Preenchido Por: ${d.preenchido_por || ""}</div>
                </div>
                <div style="margin-top:10px; font-size:9.5pt;">
                    <strong>Conferido Por:</strong> ${d.conferido_por || "___________________________"}
                </div>

                <div class="ficha-secao-titulo" style="margin-top:14px;">
                    VII. Reservado à Regional ADRA PE (SCFV - Serviço de Convivência e Fortalecimento de Vínculos)
                </div>
                <div class="ficha-opcoes">
                    ${marcarOpcao(d.status_aprovacao, ["Aprovado", "Não Aprovado", "Outro tipo de ajuda"])}
                    ${d.outro_tipo_ajuda ? `: ${d.outro_tipo_ajuda}` : ""}
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo"><strong>Data da Aprovação:</strong> ${fmtData(d.data_aprovacao)}</div>
                    <div class="ficha-campo"><strong>Aprovado Por:</strong> ${d.aprovado_por || ""}</div>
                </div>
                <div class="ficha-linha">
                    <div class="ficha-campo"><strong>Comentários:</strong> ${d.comentarios_adra || ""}</div>
                </div>
            </div>
        `;
    }

    async function abrirFichaPorId(id, imprimirDireto = false) {
        try {
            const registro = await buscarFichaPorId(id);
            renderizarModeloFicha(registro);
            modalVisualizar.classList.add("aberto");

            if (imprimirDireto) {
                setTimeout(() => window.print(), 250);
            }
        } catch (err) {
            console.error(err);
            alert(err.message);
        }
    }

    async function excluirFichaPorId(id, nome) {
        const confirmar = confirm(`Deseja realmente excluir a ficha de "${nome}"?\nEssa ação não poderá ser desfeita.`);
        if (!confirmar) return;

        try {
            const { error } = await supabaseClient
                .from(TABELA)
                .delete()
                .eq("id", id);

            if (error) throw new Error(error.message || "Erro ao excluir ficha.");

            alert("Ficha excluída com sucesso!");
            carregarTabela();
        } catch (err) {
            console.error(err);
            alert(err.message);
        }
    }

    function classeStatusBadge(status) {
        const s = (status || "").toLowerCase();
        if (s === "aprovado") return "badge-status aprovado";
        if (s.includes("não aprovado")) return "badge-status reprovado";
        return "badge-status";
    }

    async function carregarTabela() {
        try {
            let query = supabaseClient
                .from(TABELA)
                .select("*")
                .order("id", { ascending: false });

            const status = filtroStatus.value;
            if (status && status !== "Todos") {
                query = query.eq("status_aprovacao", status);
            }

            const buscaLimpa = campoBusca.value.trim().replace(/[,()]/g, " ");
            if (buscaLimpa) {
                const padrao = `%${buscaLimpa}%`;
                query = query.or(
                    `nome.ilike.${padrao},cpf.ilike.${padrao},telefone.ilike.${padrao},cadastro_numero.ilike.${padrao}`
                );
            }

            const { data, error } = await query;
            if (error) throw new Error(error.message);

            const lista = Array.isArray(data) ? data : [];
            tabelaFichas.innerHTML = "";
            if (!lista.length) {
                tabelaFichas.innerHTML = `<tr><td colspan="7" class="centro">Nenhuma ficha encontrada.</td></tr>`;
                return;
            }

            lista.forEach((item, index) => {
                const tr = document.createElement("tr");
                tr.style.animationDelay = `${Math.min(index * 0.04, 0.4)}s`;
                tr.innerHTML = `
                    <td><strong>${item.cadastro_numero || item.id}</strong></td>
                    <td>${item.nome}</td>
                    <td>${item.cpf || "—"}</td>
                    <td>${item.telefone || "—"}</td>
                    <td>${[item.bairro, item.cidade].filter(Boolean).join(" / ") || "—"}</td>
                    <td><span class="${classeStatusBadge(item.status_aprovacao)}">${item.status_aprovacao || "Em análise"}</span></td>
                    <td>
                        <div class="acoes-cell">
                            <button type="button" class="btn-acao btn-ver" data-id="${item.id}" title="Visualizar Ficha">
                                <i class="fa-solid fa-eye"></i> Ver
                            </button>
                            <button type="button" class="btn-acao btn-pdf" data-id="${item.id}" title="Baixar PDF">
                                <i class="fa-solid fa-file-pdf"></i> PDF
                            </button>
                            <button type="button" class="btn-acao btn-editar" data-id="${item.id}" title="Editar Ficha">
                                <i class="fa-solid fa-pen"></i> Editar
                            </button>
                            <button type="button" class="btn-acao btn-excluir" data-id="${item.id}" data-nome="${item.nome}" title="Excluir Ficha">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    </td>
                `;
                tabelaFichas.appendChild(tr);
            });
        } catch (err) {
            console.error("Erro Supabase:", err);
            tabelaFichas.innerHTML = `<tr><td colspan="7" class="centro">Erro ao conectar com o Supabase.</td></tr>`;
        }
    }

    tabelaFichas.addEventListener("click", function (e) {
        const btnVer = e.target.closest(".btn-ver");
        const btnPdf = e.target.closest(".btn-pdf");
        const btnEditar = e.target.closest(".btn-editar");
        const btnExcluir = e.target.closest(".btn-excluir");

        if (btnVer) abrirFichaPorId(btnVer.dataset.id, false);
        if (btnPdf) abrirFichaPorId(btnPdf.dataset.id, true);
        if (btnEditar) abrirModalEditar(btnEditar.dataset.id);
        if (btnExcluir) excluirFichaPorId(btnExcluir.dataset.id, btnExcluir.dataset.nome);
    });

    formFicha.addEventListener("submit", async function (e) {
        e.preventDefault();
        if (btnSalvarFicha.disabled) return;

        const formData = new FormData(formFicha);
        const payload = {
            beneficios: [],
            eletros: []
        };

        formData.forEach((valor, chave) => {
            if (chave === "beneficios" || chave === "eletros") {
                payload[chave].push(valor);
            } else {
                payload[chave] = valor;
            }
        });

        const familiares = [];
        listaFamiliares.querySelectorAll(".linha-familiar").forEach(linha => {
            const f = {
                nome: linha.querySelector('[data-fam="nome"]').value.trim(),
                nasc: linha.querySelector('[data-fam="nasc"]').value,
                parentesco: linha.querySelector('[data-fam="parentesco"]').value.trim(),
                ocupacao: linha.querySelector('[data-fam="ocupacao"]').value.trim(),
                escolaridade: linha.querySelector('[data-fam="escolaridade"]').value.trim()
            };
            if (f.nome || f.nasc || f.parentesco || f.ocupacao || f.escolaridade) {
                familiares.push(f);
            }
        });
        payload.familiares = familiares;

        const nome = String(payload.nome || "").trim();
        const telefone = String(payload.telefone || "").trim();
        if (!nome || !telefone) {
            alert("Nome e telefone são obrigatórios.");
            return;
        }

        const idEdicao = fichaIdInput.value.trim();

        btnSalvarFicha.disabled = true;
        const textoOriginal = btnSalvarFicha.innerHTML;
        btnSalvarFicha.textContent = "Salvando...";

        try {
            if (idEdicao) {
                const atual = await buscarFichaPorId(idEdicao);
                const fichaCompleta = Object.assign({}, atual.dados_ficha || {}, payload);
                const cadastroNumero = String(fichaCompleta.cadastro_numero || "").trim() || String(idEdicao).padStart(4, "0");
                fichaCompleta.cadastro_numero = cadastroNumero;

                const { error } = await supabaseClient
                    .from(TABELA)
                    .update({
                        cadastro_numero: cadastroNumero,
                        nome,
                        cpf: String(fichaCompleta.cpf || "").trim() || null,
                        telefone,
                        bairro: String(fichaCompleta.bairro || "").trim() || null,
                        cidade: String(fichaCompleta.cidade || "").trim() || null,
                        status_aprovacao: String(fichaCompleta.status_aprovacao || "Em análise").trim(),
                        dados_ficha: fichaCompleta,
                        updated_at: new Date().toISOString()
                    })
                    .eq("id", idEdicao);

                if (error) throw new Error(error.message || "Erro ao atualizar ficha.");
                alert("Ficha atualizada com sucesso!");
            } else {
                const cadastroInicial = String(payload.cadastro_numero || "").trim() || null;
                const { data, error } = await supabaseClient
                    .from(TABELA)
                    .insert([{
                        cadastro_numero: cadastroInicial,
                        nome,
                        cpf: String(payload.cpf || "").trim() || null,
                        telefone,
                        bairro: String(payload.bairro || "").trim() || null,
                        cidade: String(payload.cidade || "").trim() || null,
                        status_aprovacao: String(payload.status_aprovacao || "Em análise").trim(),
                        dados_ficha: payload
                    }])
                    .select()
                    .single();

                if (error) throw new Error(error.message || "Erro ao salvar ficha.");

                if (!cadastroInicial && data && data.id) {
                    const gerado = String(data.id).padStart(4, "0");
                    const dadosAtualizados = Object.assign({}, data.dados_ficha || {}, { cadastro_numero: gerado });
                    await supabaseClient
                        .from(TABELA)
                        .update({
                            cadastro_numero: gerado,
                            dados_ficha: dadosAtualizados
                        })
                        .eq("id", data.id);
                }

                alert("Ficha salva com sucesso!");
            }

            fecharModalForm();
            carregarTabela();
        } catch (err) {
            console.error(err);
            alert(err.message);
        } finally {
            btnSalvarFicha.disabled = false;
            btnSalvarFicha.innerHTML = textoOriginal;
        }
    });

    campoBusca.addEventListener("input", carregarTabela);
    filtroStatus.addEventListener("change", carregarTabela);

    supabaseClient.auth.onAuthStateChange((_event, session) => {
        atualizarEstadoAuth(session);
    });

    supabaseClient.auth.getSession().then(({ data }) => {
        atualizarEstadoAuth(data.session);
    });
});