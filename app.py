from flask import Flask, render_template, request, jsonify
app = Flask(__name__)
tasks = []
tasks_not = []

@app.route("/")
def index():
    return render_template("index.html", tasks=tasks, tasks_not=tasks_not)

@app.route("/add", methods=["POST"])
def add():
    data = request.get_json()
    task = data.get("task")
    if task:
        tasks.append(task)
        print("現在のタスク:", tasks)
        return jsonify({"status": "ok"})
    return jsonify({"status": "error"}), 400

@app.route("/delete", methods=["POST"])
def delete():
    data = request.get_json()
    task_to_delete = data.get("task")
    if task_to_delete in tasks:
        tasks.remove(task_to_delete)
        return jsonify({"status": "ok"})
    return jsonify({"status": "error"}), 400

@app.route("/add_not",methods=["POST"])
def add_not():
    data = request.get_json()
    task = data.get("task")
    if task:
        tasks_not.append(task)
        return jsonify({"status":"ok"})

    return jsonify({"status":"error"}) ,400


@app.route("/delete_not", methods=["POST"])  
def delete_not() :
    data = request.get_json()
    task_to_delete = data.get("task")
    if task_to_delete in tasks_not:
        tasks_not.remove(task_to_delete)
        return jsonify({"status":"ok"})

    return jsonify({"status":"error"}),400  






if __name__ == "__main__":
    app.run(debug=True)
