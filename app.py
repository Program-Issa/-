import os
# app.py  ―― ユーザー認証 + ユーザー別 ToDo / Not-ToDo API 完成版
from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_login import (
    LoginManager, login_user, logout_user,
    login_required, current_user, UserMixin
)
from werkzeug.security import generate_password_hash, check_password_hash



app = Flask(__name__)

# ===== Flask 基本設定 =====
app.config.update(
    SECRET_KEY=os.environ.get("SECRET_KEY", "dev-change-me"),
    SQLALCHEMY_DATABASE_URI=os.environ.get("DATABASE_URL", "sqlite:///todo.db"),
    SQLALCHEMY_TRACK_MODIFICATIONS=False,
    JSON_AS_ASCII=False,
)
try:
    # Flask 3.x ではこちらが優先される
    app.json.ensure_ascii = False
except Exception:
    pass

db = SQLAlchemy(app)

# ===== 認証セットアップ（Flask-Login） =====
login_manager = LoginManager(app)

# API向け：未ログイン時にリダイレクトではなく JSON 401 を返す
@login_manager.unauthorized_handler
def _unauth_handler():
    return jsonify({"authenticated": False, "error": "login required"}), 401


# ===== モデル定義 =====
class User(UserMixin, db.Model):
    __tablename__ = "user"
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    name = db.Column(db.String(120))

    def set_password(self, pw: str) -> None:
        self.password_hash = generate_password_hash(
            pw,
            method="pbkdf2:sha256",
            salt_length=16,
        )

    def check_password(self, pw: str) -> bool:
        return check_password_hash(self.password_hash, pw)


@login_manager.user_loader
def load_user(user_id: str):
    return User.query.get(int(user_id))


class Todo(db.Model):
    __tablename__ = "todo"
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(120), nullable=False)
    done = db.Column(db.Boolean, nullable=False, default=False)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)


class NotTodo(db.Model):
    __tablename__ = "not_todo"
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(120), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)


# 初回は todo.db とテーブルを作成（既存スキーマと違う場合はファイル削除してから）
with app.app_context():
    db.create_all()


# ===== 画面（テンプレート） =====
@app.route("/")
def index():
    # テンプレートは既存の index.html をそのまま使う想定
    return render_template("index.html")


# ===== 認証 API =====
@app.post("/api/auth/register")
def register():
    data = request.get_json(force=True)
    email = (data.get("email") or "").strip().lower()
    pw = data.get("password") or ""
    name = (data.get("name") or "").strip() or None

    if not email or not pw:
        return jsonify({"error": "email and password required"}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "email already registered"}), 409

    u = User(email=email, name=name)
    u.set_password(pw)
    db.session.add(u)
    db.session.commit()
    login_user(u)
    return jsonify({"id": u.id, "email": u.email, "name": u.name}), 201


@app.post("/api/auth/login")
def login():
    data = request.get_json(force=True)
    email = (data.get("email") or "").strip().lower()
    pw = data.get("password") or ""
    u = User.query.filter_by(email=email).first()
    if not u or not u.check_password(pw):
        return jsonify({"error": "invalid credentials"}), 401
    login_user(u)
    return jsonify({"id": u.id, "email": u.email, "name": u.name})


@app.get("/api/auth/me")
def me():
    if not current_user.is_authenticated:
        return jsonify({"authenticated": False}), 401
    return jsonify({
        "authenticated": True,
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name
    })


@app.post("/api/auth/logout")
@login_required
def logout():
    logout_user()
    return "", 204


# ===== ToDo（やること）API =====
@app.get("/api/todos")
@login_required
def list_todos():
    todos = (Todo.query
             .filter_by(user_id=current_user.id)
             .order_by(Todo.id.desc())
             .all())
    return jsonify([{"id": t.id, "title": t.title, "done": t.done} for t in todos])


@app.post("/api/todos")
@login_required
def create_todo():
    data = request.get_json(force=True)
    title = (data.get("title") or "").strip()
    if not title:
        return jsonify({"error": "title is required"}), 400
    t = Todo(title=title, user_id=current_user.id)
    db.session.add(t)
    db.session.commit()
    return jsonify({"id": t.id, "title": t.title, "done": t.done}), 201


@app.delete("/api/todos/<int:todo_id>")
@login_required
def delete_todo(todo_id: int):
    t = Todo.query.filter_by(id=todo_id, user_id=current_user.id).first_or_404()
    db.session.delete(t)
    db.session.commit()
    return "", 204


# （必要なら今後：完了切替）
# @app.patch("/api/todos/<int:todo_id>")
# @login_required
# def toggle_done(todo_id: int):
#     t = Todo.query.filter_by(id=todo_id, user_id=current_user.id).first_or_404()
#     t.done = not t.done
#     db.session.commit()
#     return jsonify({"id": t.id, "title": t.title, "done": t.done})


# ===== Not-ToDo（やらないこと）API =====
@app.get("/api/not-todos")
@login_required
def list_not_todos():
    items = (NotTodo.query
             .filter_by(user_id=current_user.id)
             .order_by(NotTodo.id.desc())
             .all())
    return jsonify([{"id": n.id, "title": n.title} for n in items])


@app.post("/api/not-todos")
@login_required
def create_not_todo():
    data = request.get_json(force=True)
    title = (data.get("title") or "").strip()  # ← .strip()（.trim()ではない）
    if not title:
        return jsonify({"error": "title is required"}), 400
    n = NotTodo(title=title, user_id=current_user.id)
    db.session.add(n)
    db.session.commit()
    return jsonify({"id": n.id, "title": n.title}), 201


@app.delete("/api/not-todos/<int:item_id>")
@login_required
def delete_not_todo(item_id: int):
    n = NotTodo.query.filter_by(id=item_id, user_id=current_user.id).first_or_404()
    db.session.delete(n)
    db.session.commit()
    return "", 204


# ===== エントリポイント =====
if __name__ == "__main__":
    app.run(debug=True)
