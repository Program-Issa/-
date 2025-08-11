document.addEventListener("DOMContentLoaded", () => {
  const doInput = document.getElementById("doInput");
  const doButton = document.querySelector(".do .addButton");
  const taskList = document.getElementById("taskList");
  const notInput = document.getElementById("not-doInput")
  const notButton = document.querySelector(".not-do .addButton")
  const notList = document.getElementById("not-taskList")

  // ✅ タスクをリストに追加する関数
  function addTaskToList(task) {
    const li = document.createElement("li");
    li.textContent = task;

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "❌";
    deleteBtn.classList.add("deleteButton");

    deleteBtn.addEventListener("click", () => {
      // ✅ サーバーに削除リクエストを送る
      fetch("/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: task })
      })
        .then(res => res.json())
        .then(data => {
          if (data.status === "ok") {
            li.remove(); // 表示から削除
          } else {
            alert("削除に失敗しました");
          }
        });
    });

    li.appendChild(deleteBtn);
    taskList.appendChild(li);
  }

  function addNotTaskToList(task) {
    const li = document.createElement("li");
    li.textContent = task;
    const deleteBtn = document.createElement("button")
    deleteBtn.textContent = "❌";
    deleteBtn.classList.add("deleteBtn");
    deleteBtn.addEventListener("click", () => {
      fetch ("/delete_not", {
        method:"POST",
        headers:{"Content-Type" : "application/json"},
        body:JSON.stringify({task : task})
      })
      .then (res => res.json())
      .then (data => {if (data.status ==="ok") li.remove();});
    });
    li.appendChild(deleteBtn);
    notList.appendChild(li);
  }
 

  // ✅ 「追加」ボタンを押したときの動作
  doButton.addEventListener("click", () => {
    const task = doInput.value.trim();
    if (task === "") return;

    // ✅ サーバーにタスク追加を送る
    fetch("/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task: task })
    })
      .then(res => res.json())
      .then(data => {
        if (data.status === "ok") {
          addTaskToList(task); // 表示にも追加
          doInput.value = ""; // 入力欄を空にする
        } else {
          alert("追加に失敗しました");
        }
      });
  });



  notButton.addEventListener("click", ()=> {
    const task = notInput.value.trim();
    if (task ==="")return;
    fetch("/add_not",{
      method: "POST",
      headers:{"Content-Type" : "application/json"},
      body:JSON.stringify({task : task})
    })
    .then(res =>res.json())
    .then(data => {
      if (data.status === "ok"){
        addNotTaskToList(task);
        notInput.value ="";
      }else{alert("追加に失敗しました");}
    });
  });




  // ✅ 最初からあるタスク（Flaskで出力されたHTML）にも削除機能をつける
  document.querySelectorAll("#taskList li").forEach(li => {
    const task = li.firstChild.textContent.trim();
    const deleteBtn = li.querySelector(".deleteButton");
    deleteBtn.addEventListener("click", () => {
      fetch("/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: task })
      })
        .then(res => res.json())
        .then(data => {
          if (data.status === "ok") {
            li.remove();
          } else {
            alert("削除に失敗しました");
          }
        });
    });
  });
});


    // ▼やらないこと側の既存 li にも削除イベントを付ける（/delete_not）
    document.querySelectorAll("#not-taskList li").forEach (li => {
      const task =li.firstChild.textContent.trim();
      const deleteBtn = querySelector(".deleteButton");
      deleteBtn.addEventListener("click", ()=> {
        fetch ("/delete_not", {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({task:task})
        })
        .then(res => res.json())
        .then(data => {
          if (data.status === "ok") {li.remove();}
          else{alert("削除に失敗しました");}
        });
      });
    });

