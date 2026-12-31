# Sarvam story recordings

Keep the API key in a GitHub Actions repository secret named SARVAM_API_KEY. Do not paste it in issues, code, conversation, logs or a Drive folder. Only trusted maintainers should have write access to a repository that holds secrets.

In Settings → Secrets and variables → Actions, choose New repository secret. Save the key there. Then go to Actions → Sarvam story voices → Run workflow on main. Preview uses three API calls. The paid full recording option requests 486 clips. The run sends the script and voice parameters to Sarvam. Review the script, workflow and tools/sarvam.py before authorizing charges.

The workflow packages audio only, as a GitHub Actions artifact. On a public repository signed-in users may download these recordings. It does not deploy the game automatically. Download the artifact and check all three performances. For a private run, put the contents of this source package, including .github/workflows, into a private repository on main. Save your secret there instead.

For local recording on Windows the optional PC package includes a preview launcher. Python 3 is required for that tool only. It accepts a selected text file containing only the key, or an environment file with SARVAM_API_KEY. The key stays out of game files. It is sent to api.sarvam.ai for authentication. Reopen index.html to hear local replacement recordings.
