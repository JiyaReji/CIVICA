import subprocess
import time
import os

print("Starting server runner...")
with open("runner_output.log", "w") as f:
    process = subprocess.Popen(
        ["venv\Scripts\python.exe", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"],
        stdout=f,
        stderr=subprocess.STDOUT,
        text=True,
        cwd=os.getcwd()
    )
    print(f"Process started with PID: {process.pid}")
    
    # Wait for 15 seconds to see if it stays alive
    for i in range(15):
        time.sleep(1)
        if process.poll() is not None:
            print(f"Process exited early with code: {process.returncode}")
            break
        print(f"Still running... ({i+1}s)")
    
    if process.poll() is None:
        print("Process still running after 15 seconds. Terminating...")
        process.terminate()
        process.wait()
    
print("Runner finished.")
