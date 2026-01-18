// Authentication System
class AuthSystem {
  constructor() {
    this.currentUser = null
    this.init()
  }

  init() {
    // Check if user is already logged in
    const savedUser = localStorage.getItem("currentUser")
    if (savedUser) {
      this.currentUser = JSON.parse(savedUser)
      this.showDashboard()
    } else {
      this.showAuth()
    }
  }

  showAuth() {
    document.getElementById("authContainer").classList.remove("hidden")
    document.getElementById("dashboard").classList.add("hidden")
  }

  showDashboard() {
    document.getElementById("authContainer").classList.add("hidden")
    document.getElementById("dashboard").classList.remove("hidden")

    if (this.currentUser) {
      document.getElementById("userName").textContent = this.currentUser.name
      document.getElementById("profileName").textContent = this.currentUser.name
      document.getElementById("profileEmail").textContent = this.currentUser.email
      document.getElementById("memberSince").textContent = this.currentUser.joinDate

      // Set avatar initial
      const avatar = document.getElementById("userAvatar")
      avatar.textContent = this.currentUser.name.charAt(0).toUpperCase()

      // Initialize P2P system for this user
      window.p2p = new P2PFileSharing(this.currentUser)
    }
  }

  showLogin() {
    document.getElementById("loginForm").classList.remove("hidden")
    document.getElementById("signupForm").classList.add("hidden")
  }

  showSignup() {
    document.getElementById("loginForm").classList.add("hidden")
    document.getElementById("signupForm").classList.remove("hidden")
  }

  login(event) {
    event.preventDefault()

    const email = document.getElementById("loginEmail").value
    const password = document.getElementById("loginPassword").value

    // Get users from localStorage
    const users = JSON.parse(localStorage.getItem("users") || "[]")
    const user = users.find((u) => u.email === email && u.password === password)

    if (user) {
      this.currentUser = user
      localStorage.setItem("currentUser", JSON.stringify(user))
      this.showToast("Login successful!", "success")
      this.showDashboard()
    } else {
      this.showToast("Invalid email or password", "error")
    }
  }

  signup(event) {
    event.preventDefault()

    const name = document.getElementById("signupName").value
    const email = document.getElementById("signupEmail").value
    const password = document.getElementById("signupPassword").value
    const confirmPassword = document.getElementById("signupConfirmPassword").value

    if (password !== confirmPassword) {
      this.showToast("Passwords do not match", "error")
      return
    }

    // Get existing users
    const users = JSON.parse(localStorage.getItem("users") || "[]")

    // Check if user already exists
    if (users.find((u) => u.email === email)) {
      this.showToast("User already exists with this email", "error")
      return
    }

    // Create new user
    const newUser = {
      id: Date.now().toString(),
      name,
      email,
      password,
      joinDate: new Date().toLocaleDateString(),
    }

    users.push(newUser)
    localStorage.setItem("users", JSON.stringify(users))

    this.currentUser = newUser
    localStorage.setItem("currentUser", JSON.stringify(newUser))

    this.showToast("Account created successfully!", "success")
    this.showDashboard()
  }

  logout() {
    this.currentUser = null
    localStorage.removeItem("currentUser")
    this.showToast("Logged out successfully", "success")
    this.showAuth()

    // Clear forms
    document.getElementById("loginEmail").value = ""
    document.getElementById("loginPassword").value = ""
    this.showLogin()
  }

  showToast(message, type = "info") {
    const toast = document.getElementById("toast")
    const toastMessage = document.getElementById("toastMessage")

    toastMessage.textContent = message
    toast.className = `toast show ${type}`

    setTimeout(() => {
      toast.classList.remove("show")
    }, 3000)
  }
}

// Enhanced P2P File Sharing System
class P2PFileSharing {
  constructor(user) {
    this.currentUser = user
    this.peerId = this.generatePeerId()
    this.myFiles = []
    this.networkFiles = []
    this.eventListenersSetup = false
    this.currentPreviewFile = null
    this.initForUser(user)
  }

  initForUser(user) {
    this.currentUser = user
    this.eventListenersSetup = false
    this.loadUserData()
    this.setupEventListeners()
    this.renderMyFiles()
    this.renderNetworkFiles()
    this.simulateNetworkActivity()

    document.getElementById("peerId").textContent = this.peerId
  }

  generatePeerId() {
    return "PEER-" + Math.random().toString(36).substr(2, 6).toUpperCase()
  }

  loadUserData() {
    const userKey = `user_${this.currentUser.id}`
    this.myFiles = JSON.parse(localStorage.getItem(`${userKey}_files`) || "[]")
    this.networkFiles = JSON.parse(localStorage.getItem("networkFiles") || "[]")
  }

  saveUserData() {
    const userKey = `user_${this.currentUser.id}`
    localStorage.setItem(`${userKey}_files`, JSON.stringify(this.myFiles))
    localStorage.setItem("networkFiles", JSON.stringify(this.networkFiles))
  }

  setupEventListeners() {
    if (this.eventListenersSetup) {
      return
    }
    this.eventListenersSetup = true

    const fileInput = document.getElementById("fileInput")
    const uploadArea = document.getElementById("uploadArea")
    const searchInput = document.getElementById("searchInput")

    // Clear any existing event listeners
    fileInput.replaceWith(fileInput.cloneNode(true))
    const newFileInput = document.getElementById("fileInput")

    // File input change - simplified and more reliable
    newFileInput.addEventListener(
      "change",
      (e) => {
        e.preventDefault()
        e.stopPropagation()
        this.handleFileSelect(e)
      },
      { passive: false },
    )

    // Drag and drop events - improved for mobile
    uploadArea.addEventListener(
      "dragover",
      (e) => {
        e.preventDefault()
        e.stopPropagation()
        uploadArea.classList.add("dragover")
      },
      { passive: false },
    )

    uploadArea.addEventListener(
      "dragleave",
      (e) => {
        e.preventDefault()
        e.stopPropagation()
        // Only remove dragover if we're actually leaving the upload area
        if (!uploadArea.contains(e.relatedTarget)) {
          uploadArea.classList.remove("dragover")
        }
      },
      { passive: false },
    )

    uploadArea.addEventListener(
      "drop",
      (e) => {
        e.preventDefault()
        e.stopPropagation()
        uploadArea.classList.remove("dragover")
        this.handleFileSelect(e)
      },
      { passive: false },
    )

    // Search functionality
    searchInput.addEventListener("input", () => this.searchFiles())

    // Simplified click handlers - remove conflicting events
    const chooseFilesBtn = uploadArea.querySelector(".btn-primary")
    if (chooseFilesBtn) {
      // Remove any existing click handlers
      chooseFilesBtn.replaceWith(chooseFilesBtn.cloneNode(true))
      const newBtn = uploadArea.querySelector(".btn-primary")

      newBtn.addEventListener(
        "click",
        (e) => {
          e.preventDefault()
          e.stopPropagation()
          console.log("Choose files button clicked") // Debug log
          newFileInput.click()
        },
        { passive: false },
      )
    }
  }

  handleFileSelect(event) {
    console.log("File select triggered", event.type) // Debug log

    let files = null

    if (event.type === "drop") {
      files = event.dataTransfer?.files
    } else if (event.type === "change") {
      files = event.target?.files
    }

    if (!files || files.length === 0) {
      console.log("No files selected or files array is empty")
      return
    }

    console.log(`Processing ${files.length} files`) // Debug log

    // Prevent the file input from being cleared immediately
    const fileInput = document.getElementById("fileInput")

    let successCount = 0
    const filesToProcess = Array.from(files)

    // Process files with a small delay to prevent UI conflicts
    setTimeout(() => {
      filesToProcess.forEach((file, index) => {
        try {
          console.log(`Processing file ${index + 1}: ${file.name}`) // Debug log

          const fileData = {
            id: this.generateFileId(),
            name: file.name,
            size: this.formatFileSize(file.size),
            type: file.type || "application/octet-stream",
            dateShared: new Date().toLocaleDateString(),
            peerId: this.peerId,
            userId: this.currentUser.id,
            userName: this.currentUser.name,
            file: file,
          }

          this.myFiles.push(fileData)

          const networkFile = { ...fileData }
          delete networkFile.file
          this.networkFiles.push(networkFile)

          successCount++
        } catch (error) {
          console.error("Error processing file:", file.name, error)
        }
      })

      if (successCount > 0) {
        this.saveUserData()
        this.renderMyFiles()
        this.renderNetworkFiles()

        window.auth.showToast(`${successCount} file(s) uploaded successfully!`, "success")
      } else {
        window.auth.showToast("Failed to upload files. Please try again.", "error")
      }

      // Clear the file input after processing
      setTimeout(() => {
        if (fileInput.value) {
          fileInput.value = ""
        }
      }, 100)
    }, 50)
  }

  generateFileId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  }

  formatFileSize(bytes) {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  getFileIcon(type) {
    if (type.startsWith("image/")) return "🖼️"
    if (type.startsWith("video/")) return "🎥"
    if (type.startsWith("audio/")) return "🎵"
    if (type.includes("pdf")) return "📄"
    if (type.includes("text")) return "📝"
    if (type.includes("zip") || type.includes("rar")) return "📦"
    return "📁"
  }

  canPreview(type) {
    return (
      type.startsWith("image/") ||
      type.startsWith("video/") ||
      type.startsWith("audio/") ||
      type.includes("pdf") ||
      type.startsWith("text/") ||
      type.includes("json") ||
      type.includes("xml") ||
      type.includes("csv")
    )
  }

  renderMyFiles() {
    const container = document.getElementById("myFiles")

    if (this.myFiles.length === 0) {
      container.innerHTML = '<div class="no-files">No files shared yet</div>'
      return
    }

    container.innerHTML = this.myFiles
      .map(
        (file) => `
      <div class="file-card">
        <div class="file-header">
          <span class="file-icon">${this.getFileIcon(file.type)}</span>
          <div class="file-info">
            <h3>${file.name}</h3>
            <p>${file.type}</p>
          </div>
        </div>
        <div class="file-meta">
          <span>Size: ${file.size}</span>
          <span>Shared: ${file.dateShared}</span>
        </div>
        <div class="file-actions">
          ${
            this.canPreview(file.type)
              ? `<button class="btn btn-secondary btn-small" onclick="window.p2p.previewMyFile('${file.id}')">
              Preview
            </button>`
              : ""
          }
          <button class="btn btn-secondary btn-small" onclick="window.p2p.removeFile('${file.id}')">
            Remove
          </button>
          <button class="btn btn-primary btn-small" onclick="window.p2p.downloadMyFile('${file.id}')">
            Download
          </button>
        </div>
      </div>
    `,
      )
      .join("")
  }

  renderNetworkFiles() {
    const container = document.getElementById("networkFiles")
    const searchTerm = document.getElementById("searchInput").value.toLowerCase()

    const filesToShow = this.networkFiles.filter(
      (file) =>
        file.userId !== this.currentUser.id &&
        (searchTerm === "" ||
          file.name.toLowerCase().includes(searchTerm) ||
          file.type.toLowerCase().includes(searchTerm) ||
          (file.userName && file.userName.toLowerCase().includes(searchTerm))),
    )

    if (filesToShow.length === 0) {
      container.innerHTML = '<div class="no-files">No files available on network</div>'
      return
    }

    container.innerHTML = filesToShow
      .map(
        (file) => `
      <div class="file-card">
        <div class="file-header">
          <span class="file-icon">${this.getFileIcon(file.type)}</span>
          <div class="file-info">
            <h3>${file.name}</h3>
            <p>${file.type}</p>
          </div>
        </div>
        <div class="file-meta">
          <span>Size: ${file.size}</span>
          <span>From: ${file.userName || file.peerId}</span>
        </div>
        <div class="file-actions">
          ${
            this.canPreview(file.type)
              ? `<button class="btn btn-secondary btn-small" onclick="window.p2p.previewNetworkFile('${file.id}')">
              Preview
            </button>`
              : ""
          }
          <button class="btn btn-primary btn-small" onclick="window.p2p.downloadFile('${file.id}')">
            Download
          </button>
        </div>
      </div>
    `,
      )
      .join("")
  }

  previewMyFile(fileId) {
    const file = this.myFiles.find((f) => f.id === fileId)
    if (file && file.file) {
      this.showPreview(file, file.file)
    }
  }

  previewNetworkFile(fileId) {
    const file = this.networkFiles.find((f) => f.id === fileId)
    if (file) {
      // For network files, we'll show a simulated preview
      this.showPreview(file, null)
    }
  }

  showPreview(fileData, actualFile) {
    this.currentPreviewFile = fileData
    const modal = document.getElementById("previewModal")
    const title = document.getElementById("previewTitle")
    const content = document.getElementById("previewContent")
    const downloadBtn = document.getElementById("previewDownloadBtn")

    title.textContent = fileData.name
    content.innerHTML = '<div class="preview-loading">Loading preview...</div>'

    // Set up download button
    downloadBtn.onclick = () => {
      if (actualFile) {
        this.downloadMyFile(fileData.id)
      } else {
        this.downloadFile(fileData.id)
      }
    }

    modal.style.display = "block"

    // Generate preview content
    setTimeout(() => {
      this.generatePreviewContent(fileData, actualFile, content)
    }, 500)
  }

  generatePreviewContent(fileData, actualFile, container) {
    const type = fileData.type

    try {
      if (type.startsWith("image/")) {
        this.previewImage(fileData, actualFile, container)
      } else if (type.startsWith("video/")) {
        this.previewVideo(fileData, actualFile, container)
      } else if (type.startsWith("audio/")) {
        this.previewAudio(fileData, actualFile, container)
      } else if (type.includes("pdf")) {
        this.previewPDF(fileData, actualFile, container)
      } else if (type.startsWith("text/") || type.includes("json") || type.includes("xml") || type.includes("csv")) {
        this.previewText(fileData, actualFile, container)
      } else {
        this.previewUnsupported(fileData, container)
      }
    } catch (error) {
      container.innerHTML = '<div class="preview-error">Error loading preview</div>'
    }
  }

  previewImage(fileData, actualFile, container) {
    if (actualFile) {
      const url = URL.createObjectURL(actualFile)
      container.innerHTML = `<img src="${url}" alt="${fileData.name}" class="preview-image" onload="URL.revokeObjectURL(this.src)">`
    } else {
      // Simulated preview for network files
      container.innerHTML = `
        <div class="file-info-preview">
          <span class="file-icon-large">🖼️</span>
          <h4>${fileData.name}</h4>
          <p>Image File</p>
          <p>Size: ${fileData.size}</p>
          <p>From: ${fileData.userName || fileData.peerId}</p>
          <p style="margin-top: 20px; font-style: italic;">Preview available after download</p>
        </div>
      `
    }
  }

  previewVideo(fileData, actualFile, container) {
    if (actualFile) {
      const url = URL.createObjectURL(actualFile)
      container.innerHTML = `
        <video controls class="preview-video">
          <source src="${url}" type="${fileData.type}">
          Your browser does not support the video tag.
        </video>
      `
    } else {
      container.innerHTML = `
        <div class="file-info-preview">
          <span class="file-icon-large">🎥</span>
          <h4>${fileData.name}</h4>
          <p>Video File</p>
          <p>Size: ${fileData.size}</p>
          <p>From: ${fileData.userName || fileData.peerId}</p>
          <p style="margin-top: 20px; font-style: italic;">Preview available after download</p>
        </div>
      `
    }
  }

  previewAudio(fileData, actualFile, container) {
    if (actualFile) {
      const url = URL.createObjectURL(actualFile)
      container.innerHTML = `
        <div style="text-align: center;">
          <div class="file-info-preview" style="margin-bottom: 20px;">
            <span class="file-icon-large">🎵</span>
            <h4>${fileData.name}</h4>
            <p>Audio File</p>
            <p>Size: ${fileData.size}</p>
          </div>
          <audio controls class="preview-audio">
            <source src="${url}" type="${fileData.type}">
            Your browser does not support the audio tag.
          </audio>
        </div>
      `
    } else {
      container.innerHTML = `
        <div class="file-info-preview">
          <span class="file-icon-large">🎵</span>
          <h4>${fileData.name}</h4>
          <p>Audio File</p>
          <p>Size: ${fileData.size}</p>
          <p>From: ${fileData.userName || fileData.peerId}</p>
          <p style="margin-top: 20px; font-style: italic;">Preview available after download</p>
        </div>
      `
    }
  }

  previewPDF(fileData, actualFile, container) {
    if (actualFile) {
      const url = URL.createObjectURL(actualFile)
      container.innerHTML = `<iframe src="${url}" class="preview-document" title="${fileData.name}"></iframe>`
    } else {
      container.innerHTML = `
        <div class="file-info-preview">
          <span class="file-icon-large">📄</span>
          <h4>${fileData.name}</h4>
          <p>PDF Document</p>
          <p>Size: ${fileData.size}</p>
          <p>From: ${fileData.userName || fileData.peerId}</p>
          <p style="margin-top: 20px; font-style: italic;">Preview available after download</p>
        </div>
      `
    }
  }

  previewText(fileData, actualFile, container) {
    if (actualFile) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const content = e.target.result
        container.innerHTML = `<pre class="preview-text">${this.escapeHtml(content)}</pre>`
      }
      reader.readAsText(actualFile)
    } else {
      // Simulated text content for network files
      const sampleContent = `Sample content for ${fileData.name}

This is a simulated preview of the text file.
The actual content will be available after download.

File Information:
- Name: ${fileData.name}
- Size: ${fileData.size}
- Type: ${fileData.type}
- From: ${fileData.userName || fileData.peerId}
- Shared: ${fileData.dateShared}

Download the file to view the complete content.`

      container.innerHTML = `<pre class="preview-text">${sampleContent}</pre>`
    }
  }

  previewUnsupported(fileData, container) {
    container.innerHTML = `
      <div class="file-info-preview">
        <span class="file-icon-large">${this.getFileIcon(fileData.type)}</span>
        <h4>${fileData.name}</h4>
        <p>${fileData.type}</p>
        <p>Size: ${fileData.size}</p>
        <p>From: ${fileData.userName || fileData.peerId}</p>
        <p style="margin-top: 20px; font-style: italic;">Preview not available for this file type</p>
      </div>
    `
  }

  escapeHtml(text) {
    const div = document.createElement("div")
    div.textContent = text
    return div.innerHTML
  }

  closePreviewModal() {
    document.getElementById("previewModal").style.display = "none"
    this.currentPreviewFile = null
  }

  searchFiles() {
    this.renderNetworkFiles()
  }

  removeFile(fileId) {
    this.myFiles = this.myFiles.filter((file) => file.id !== fileId)
    this.networkFiles = this.networkFiles.filter((file) => file.id !== fileId)
    this.saveUserData()
    this.renderMyFiles()
    this.renderNetworkFiles()
    window.auth.showToast("File removed successfully", "success")
  }

  downloadMyFile(fileId) {
    const file = this.myFiles.find((f) => f.id === fileId)
    if (file && file.file) {
      this.triggerDownload(file.file, file.name)
    }
  }

  downloadFile(fileId) {
    const file = this.networkFiles.find((f) => f.id === fileId)
    if (!file) return

    document.getElementById("downloadFileName").textContent = file.name
    document.getElementById("downloadModal").style.display = "block"
    this.simulateDownload(file)
  }

  simulateDownload(file) {
    const progressBar = document.getElementById("downloadProgress")
    const statusText = document.getElementById("downloadStatus")
    let progress = 0

    const statuses = [
      "Connecting to peer...",
      "Establishing secure connection...",
      "Downloading file...",
      "Verifying file integrity...",
      "Download complete!",
    ]

    const interval = setInterval(() => {
      progress += Math.random() * 20
      if (progress > 100) progress = 100

      progressBar.style.width = progress + "%"

      if (progress < 20) statusText.textContent = statuses[0]
      else if (progress < 40) statusText.textContent = statuses[1]
      else if (progress < 80) statusText.textContent = statuses[2]
      else if (progress < 100) statusText.textContent = statuses[3]
      else statusText.textContent = statuses[4]

      if (progress >= 100) {
        clearInterval(interval)
        setTimeout(() => {
          this.closeDownloadModal()
          this.createDummyDownload(file.name)
          window.auth.showToast("File downloaded successfully!", "success")
        }, 1000)
      }
    }, 200)
  }

  createDummyDownload(filename) {
    const content = `This is a simulated download of ${filename}\nDownloaded by: ${this.currentUser.name}\nFrom P2P File Sharing Network\nTimestamp: ${new Date().toISOString()}`
    const blob = new Blob([content], { type: "text/plain" })
    this.triggerDownload(blob, `downloaded_${filename}.txt`)
  }

  triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  closeDownloadModal() {
    document.getElementById("downloadModal").style.display = "none"
    document.getElementById("downloadProgress").style.width = "0%"
  }

  simulateNetworkActivity() {
    if (this.networkFiles.filter((f) => f.userId !== this.currentUser.id).length === 0) {
      const dummyFiles = [
        {
          id: "dummy1",
          name: "presentation.pdf",
          size: "2.5 MB",
          type: "application/pdf",
          dateShared: "2024-01-15",
          peerId: "PEER-001",
          userId: "dummy_user_1",
          userName: "Alice Johnson",
        },
        {
          id: "dummy2",
          name: "music_track.mp3",
          size: "4.2 MB",
          type: "audio/mpeg",
          dateShared: "2024-01-14",
          peerId: "PEER-002",
          userId: "dummy_user_2",
          userName: "Bob Smith",
        },
        {
          id: "dummy3",
          name: "vacation_photo.jpg",
          size: "1.8 MB",
          type: "image/jpeg",
          dateShared: "2024-01-13",
          peerId: "PEER-003",
          userId: "dummy_user_3",
          userName: "Carol Davis",
        },
        {
          id: "dummy4",
          name: "report.txt",
          size: "156 KB",
          type: "text/plain",
          dateShared: "2024-01-12",
          peerId: "PEER-004",
          userId: "dummy_user_4",
          userName: "David Wilson",
        },
      ]

      this.networkFiles.push(...dummyFiles)
      this.saveUserData()
      this.renderNetworkFiles()
    }

    setInterval(() => {
      const peers = document.querySelectorAll(".peer-status")
      peers.forEach((peer) => {
        if (Math.random() > 0.9) {
          peer.classList.toggle("online")
          peer.classList.toggle("offline")
        }
      })
    }, 5000)
  }
}

// Global functions
window.closeDownloadModal = () => window.p2p.closeDownloadModal()
window.closePreviewModal = () => window.p2p.closePreviewModal()
window.searchFiles = () => window.p2p.searchFiles()

// Initialize authentication system
const auth = new AuthSystem()
