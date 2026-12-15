from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


def agora():
    return datetime.now(timezone.utc)


class BeneficiarioCantata(db.Model):
    __tablename__ = "beneficiarios_cantata"

    id = db.Column(db.Integer, primary_key=True)
    cadastro_numero = db.Column(db.String(30))
    nome = db.Column(db.String(150), nullable=False)
    cpf = db.Column(db.String(20))
    telefone = db.Column(db.String(30))
    bairro = db.Column(db.String(100))
    cidade = db.Column(db.String(100))
    status_aprovacao = db.Column(db.String(40), default="Em análise")
    dados_ficha = db.Column(db.JSON, nullable=False, default=dict)
    criado_em = db.Column(db.DateTime(timezone=True), default=agora)

    def para_dict(self):
        return {
            "id": self.id,
            "cadastro_numero": self.cadastro_numero or f"{self.id:04d}",
            "nome": self.nome,
            "cpf": self.cpf,
            "telefone": self.telefone,
            "bairro": self.bairro,
            "cidade": self.cidade,
            "status_aprovacao": self.status_aprovacao,
            "dados_ficha": self.dados_ficha or {},
            "criado_em": self.criado_em.isoformat() if self.criado_em else None,
        }