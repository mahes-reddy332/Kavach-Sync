"""Local competition demo. Financial data stays in the browser."""
import webbrowser
from threading import Timer
from flask import Flask, render_template

app = Flask(__name__)

@app.get("/")
def simulator():
    return render_template("index.html")

if __name__ == "__main__":
    Timer(1.0, lambda: webbrowser.open("http://127.0.0.1:5050/")).start()
    app.run(host="127.0.0.1", port=5050, debug=False)
