from flask import Flask, jsonify, request
from flask_cors import CORS
from models.modelo import BeneficiarioCantata, db

app = Flask(__name__)
CORS(app)

# URL direta do seu Supabase (troque [YOUR-DATABASE-PASSWORD] pela sua senha)
DATABASE_URL = (
    "postgresql://postgres:Cantatavarzea"
    "@db.mfmdnsxxkpumnnqkuuug.supabase.co:5432/postgres?sslmode=require"
)

app.config["SQLALCHEMY_DATABASE_URI"] = DATABASE_URL
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"pool_pre_ping": True}

db.init_app(app)

# Cria as tabelas no Supabase assim que o servidor iniciar
with app.app_context():
    db.create_all()


@app.route("/")
def home():
    total = BeneficiarioCantata.query.count()
    return jsonify({"mensagem": "API da Cantata rodando!", "total_fichas": total})


# ==========================================
# CREATE (C) - Cadastrar ficha
# ==========================================
@app.route("/fichas", methods=["POST"])
def criar_ficha():
    dados = request.get_json(silent=True) or {}

    nome = str(dados.get("nome") or "").strip()
    telefone = str(dados.get("telefone") or "").strip()

    if not nome or not telefone:
        return jsonify({"erro": "Nome e telefone são obrigatórios."}), 400

    ficha = BeneficiarioCantata(
        cadastro_numero=str(dados.get("cadastro_numero") or "").strip() or None,
        nome=nome,
        cpf=str(dados.get("cpf") or "").strip() or None,
        telefone=telefone,
        bairro=str(dados.get("bairro") or "").strip() or None,
        cidade=str(dados.get("cidade") or "").strip() or None,
        status_aprovacao=str(dados.get("status_aprovacao") or "Em análise").strip(),
        dados_ficha=dados,
    )

    db.session.add(ficha)
    db.session.commit()

    if not ficha.cadastro_numero:
        ficha.cadastro_numero = f"{ficha.id:04d}"
        dados["cadastro_numero"] = ficha.cadastro_numero
        ficha.dados_ficha = dados
        db.session.commit()

    return jsonify({
        "mensagem": "Ficha salva com sucesso!",
        "id": ficha.id,
        "ficha": ficha.para_dict(),
    }), 201


# ==========================================
# READ (R) - Listar e buscar fichas
# ==========================================
@app.route("/fichas", methods=["GET"])
def listar_fichas():
    busca = request.args.get("busca", "").strip()
    status = request.args.get("status", "").strip()

    consulta = BeneficiarioCantata.query

    if busca:
        consulta = consulta.filter(
            db.or_(
                BeneficiarioCantata.nome.ilike(f"%{busca}%"),
                BeneficiarioCantata.cpf.ilike(f"%{busca}%"),
                BeneficiarioCantata.telefone.ilike(f"%{busca}%"),
                BeneficiarioCantata.cadastro_numero.ilike(f"%{busca}%"),
            )
        )

    if status and status != "Todos":
        consulta = consulta.filter(BeneficiarioCantata.status_aprovacao == status)

    fichas = consulta.order_by(BeneficiarioCantata.id.desc()).all()
    return jsonify([f.para_dict() for f in fichas])


# ==========================================
# READ (R) - Buscar 1 ficha pelo ID
# ==========================================
@app.route("/fichas/<int:id>", methods=["GET"])
def pegar_ficha(id):
    ficha = db.session.get(BeneficiarioCantata, id)
    if not ficha:
        return jsonify({"erro": "Ficha não encontrada."}), 404

    return jsonify(ficha.para_dict())


# ==========================================
# UPDATE (U) - Editar ficha
# ==========================================
@app.route("/fichas/<int:id>", methods=["PUT", "PATCH"])
def editar_ficha(id):
    ficha = db.session.get(BeneficiarioCantata, id)
    if not ficha:
        return jsonify({"erro": "Ficha não encontrada."}), 404

    dados = request.get_json(silent=True) or {}
    nome = str(dados.get("nome") or "").strip()
    telefone = str(dados.get("telefone") or "").strip()

    if not nome or not telefone:
        return jsonify({"erro": "Nome e telefone são obrigatórios."}), 400

    ficha_completa = dict(ficha.dados_ficha or {})
    ficha_completa.update(dados)

    ficha.nome = nome
    ficha.telefone = telefone
    ficha.cpf = str(ficha_completa.get("cpf") or "").strip() or None
    ficha.bairro = str(ficha_completa.get("bairro") or "").strip() or None
    ficha.cidade = str(ficha_completa.get("cidade") or "").strip() or None
    ficha.status_aprovacao = str(ficha_completa.get("status_aprovacao") or "Em análise").strip()
    ficha.cadastro_numero = str(ficha_completa.get("cadastro_numero") or "").strip() or f"{ficha.id:04d}"
    ficha.dados_ficha = ficha_completa

    db.session.commit()

    return jsonify({
        "mensagem": "Ficha atualizada com sucesso!",
        "ficha": ficha.para_dict(),
    })


# ==========================================
# DELETE (D) - Excluir ficha
# ==========================================
@app.route("/fichas/<int:id>", methods=["DELETE"])
def excluir_ficha(id):
    ficha = db.session.get(BeneficiarioCantata, id)
    if not ficha:
        return jsonify({"erro": "Ficha não encontrada."}), 404

    db.session.delete(ficha)
    db.session.commit()

    return jsonify({"mensagem": "Ficha excluída com sucesso!"})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)