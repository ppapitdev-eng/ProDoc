
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { User, UserRole, Project, Document } from './types';
import { PlusIcon, FolderIcon, DocumentIcon, DownloadIcon, TrashIcon, SearchIcon, LogoutIcon, ArrowLeftIcon, UploadIcon, EyeIcon, CsvIcon } from './components/icons';

// --- MOCK DATA & LOCALSTORAGE --- //

const MOCK_USERS: User[] = [
  { id: '1', username: 'admin', role: UserRole.Admin },
  { id: '2', username: 'user', role: UserRole.User },
];

const getInitialData = <T,>(key: string, fallback: T): T => {
  try {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (error) {
    console.error(`Error reading from localStorage key “${key}”:`, error);
    return fallback;
  }
};

// --- HELPER COMPONENTS (Defined outside App to prevent re-renders) --- //

const Spinner: React.FC = () => (
  <div className="flex justify-center items-center h-full">
    <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
  </div>
);

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}
const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 transition-opacity" onClick={onClose}>
      <div className="bg-surface rounded-lg shadow-xl w-full max-w-md m-4 p-6 transform transition-all" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-text-primary">{title}</h3>
          <button onClick={onClose} className="text-text-secondary hover:text-text-primary">&times;</button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
};

interface HeaderProps {
  currentUser: User;
  onLogout: () => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  showSearch: boolean;
}
const Header: React.FC<HeaderProps> = ({ currentUser, onLogout, searchTerm, setSearchTerm, showSearch }) => (
  <header className="bg-surface p-4 shadow-md flex justify-between items-center sticky top-0 z-40">
    <div className="flex items-center space-x-2">
      <FolderIcon className="w-8 h-8 text-primary" />
      <h1 className="text-2xl font-bold text-text-primary">Project Wise</h1>
    </div>
    <div className="flex items-center space-x-6">
      {showSearch && (
        <div className="relative">
          <input
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-background border border-border rounded-md py-2 pl-10 pr-4 text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <SearchIcon className="w-5 h-5 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
        </div>
      )}
      <div className="text-text-secondary">Welcome, <span className="font-semibold text-text-primary">{currentUser.username}</span> ({currentUser.role})</div>
      <button onClick={onLogout} className="flex items-center space-x-2 text-text-secondary hover:text-red-500 transition-colors">
        <LogoutIcon className="w-6 h-6" />
        <span>Logout</span>
      </button>
    </div>
  </header>
);

// --- APP COMPONENT --- //

export default function App() {
  // --- STATE MANAGEMENT --- //
  const [currentUser, setCurrentUser] = useState<User | null>(getInitialData('currentUser', null));
  const [projects, setProjects] = useState<Project[]>(() => getInitialData('projects', []));
  const [documents, setDocuments] = useState<Document[]>(() => getInitialData('documents', []));
  const [view, setView] = useState<{ screen: 'dashboard' | 'project'; projectId?: string }>({ screen: 'dashboard' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // --- LOCALSTORAGE SYNC --- //
  useEffect(() => {
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('projects', JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem('documents', JSON.stringify(documents));
  }, [documents]);

  // --- AUTHENTICATION --- //
  const handleLogin = (username: string): boolean => {
    const user = MOCK_USERS.find(u => u.username === username);
    if (user) {
      setCurrentUser(user);
      return true;
    }
    return false;
  };
  const handleLogout = () => setCurrentUser(null);

  // --- DATA MANIPULATION --- //
  const addProject = (name: string, description: string) => {
    const newProject: Project = {
      id: Date.now().toString(),
      name,
      description,
      createdAt: new Date().toISOString(),
    };
    setProjects(prev => [...prev, newProject]);
  };

  const addDocument = (projectId: string, file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const newDocument: Document = {
        id: Date.now().toString(),
        projectId,
        name: file.name,
        type: file.type,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        fileDataUrl: event.target?.result as string,
      };
      setDocuments(prev => [...prev, newDocument]);
    };
    reader.readAsDataURL(file);
  };

  const deleteDocument = (docId: string) => {
    setDocuments(docs => docs.filter(doc => doc.id !== docId));
  };

  const deleteProject = (projectId: string) => {
    setProjects(projs => projs.filter(p => p.id !== projectId));
    setDocuments(docs => docs.filter(d => d.projectId !== projectId));
  };

  // --- DERIVED STATE & MEMOIZATION --- //
  const filteredProjects = useMemo(() =>
    projects.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())),
    [projects, searchTerm]
  );

  const getDocumentsForCurrentProject = useCallback(() => {
    if (view.screen !== 'project' || !view.projectId) return [];
    return documents
      .filter(d => d.projectId === view.projectId)
      .filter(d => d.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [documents, view, searchTerm]);
  

  // --- RENDER LOGIC --- //
  if (loading) return <div className="h-screen w-screen bg-background"><Spinner /></div>;
  if (!currentUser) return <LoginScreen onLogin={handleLogin} />;
  
  return (
    <div className="min-h-screen bg-background text-text-primary">
      <Header 
        currentUser={currentUser} 
        onLogout={handleLogout} 
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        showSearch={true}
      />
      <main className="p-8">
        {view.screen === 'dashboard' ? (
          <DashboardScreen
            projects={filteredProjects}
            documents={documents}
            onSelectProject={(projectId) => { setView({ screen: 'project', projectId }); setSearchTerm(''); }}
            onAddProject={addProject}
            onDeleteProject={deleteProject}
            currentUser={currentUser}
          />
        ) : view.projectId && (
          <ProjectScreen
            project={projects.find(p => p.id === view.projectId)}
            documents={getDocumentsForCurrentProject()}
            onBack={() => { setView({ screen: 'dashboard' }); setSearchTerm(''); }}
            onAddDocument={addDocument}
            onDeleteDocument={deleteDocument}
            currentUser={currentUser}
          />
        )}
      </main>
    </div>
  );
}

// --- SCREEN COMPONENTS --- //

interface LoginScreenProps { onLogin: (username: string) => boolean; }
const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onLogin(username)) {
      setError('Invalid username. Try "admin" or "user".');
    } else {
      setError('');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="w-full max-w-sm p-8 space-y-8 bg-surface rounded-xl shadow-lg">
        <div className="text-center">
            <FolderIcon className="w-16 h-16 text-primary mx-auto" />
            <h1 className="mt-4 text-3xl font-extrabold text-text-primary">Project Wise</h1>
            <p className="mt-2 text-text-secondary">Sign in to manage your documents</p>
        </div>
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="username" className="text-sm font-bold text-gray-400 block">Username</label>
            <input 
              id="username" 
              type="text" 
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full p-3 mt-2 text-text-primary bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="admin / user"
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button type="submit" className="w-full py-3 font-bold text-white bg-primary rounded-lg hover:bg-indigo-700 transition duration-300">
            Login
          </button>
        </form>
      </div>
    </div>
  );
};

interface DashboardScreenProps {
  projects: Project[];
  documents: Document[];
  onSelectProject: (projectId: string) => void;
  onAddProject: (name: string, description: string) => void;
  onDeleteProject: (projectId: string) => void;
  currentUser: User;
}
const DashboardScreen: React.FC<DashboardScreenProps> = ({ projects, documents, onSelectProject, onAddProject, onDeleteProject, currentUser }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');

  const handleAddProject = () => {
    if (newProjectName.trim()) {
      onAddProject(newProjectName, newProjectDesc);
      setNewProjectName('');
      setNewProjectDesc('');
      setIsModalOpen(false);
    }
  };

  return (
    <div>
      <h2 className="text-3xl font-bold mb-6 text-text-primary">Projects Dashboard</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {projects.map(project => (
          <ProjectCard 
            key={project.id}
            project={project}
            docCount={documents.filter(d => d.projectId === project.id).length}
            onSelect={() => onSelectProject(project.id)}
            onDelete={() => onDeleteProject(project.id)}
            canDelete={currentUser.role === UserRole.Admin}
          />
        ))}
      </div>
       {currentUser.role === UserRole.Admin && (
        <button onClick={() => setIsModalOpen(true)} className="fixed bottom-10 right-10 bg-primary text-white p-4 rounded-full shadow-lg hover:bg-indigo-700 transition-transform hover:scale-110">
          <PlusIcon className="w-8 h-8" />
        </button>
       )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Project">
        <div className="space-y-4">
          <input type="text" placeholder="Project Name" value={newProjectName} onChange={e => setNewProjectName(e.target.value)} className="w-full p-2 bg-background border border-border rounded-md text-text-primary"/>
          <textarea placeholder="Project Description" value={newProjectDesc} onChange={e => setNewProjectDesc(e.target.value)} className="w-full p-2 bg-background border border-border rounded-md text-text-primary h-24"/>
          <button onClick={handleAddProject} className="w-full py-2 bg-primary text-white rounded-md hover:bg-indigo-700">Create</button>
        </div>
      </Modal>
    </div>
  );
};

interface ProjectCardProps {
  project: Project;
  docCount: number;
  onSelect: () => void;
  onDelete: () => void;
  canDelete: boolean;
}
const ProjectCard: React.FC<ProjectCardProps> = ({ project, docCount, onSelect, onDelete, canDelete }) => (
  <div className="bg-surface rounded-lg p-5 shadow-lg flex flex-col justify-between transition-transform transform hover:-translate-y-1 cursor-pointer group">
    <div onClick={onSelect}>
      <div className="flex items-center space-x-3 mb-3">
        <FolderIcon className="w-7 h-7 text-primary" />
        <h3 className="text-xl font-bold text-text-primary truncate">{project.name}</h3>
      </div>
      <p className="text-text-secondary text-sm mb-4 h-10 overflow-hidden">{project.description || 'No description provided.'}</p>
    </div>
    <div className="flex justify-between items-center text-sm text-text-secondary border-t border-border pt-3">
      <span>{docCount} document{docCount !== 1 ? 's' : ''}</span>
      {canDelete && (
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
          <TrashIcon className="w-5 h-5" />
        </button>
      )}
    </div>
  </div>
);

interface ProjectScreenProps {
  project?: Project;
  documents: Document[];
  onBack: () => void;
  onAddDocument: (projectId: string, file: File) => void;
  onDeleteDocument: (docId: string) => void;
  currentUser: User;
}
const ProjectScreen: React.FC<ProjectScreenProps> = ({ project, documents, onBack, onAddDocument, onDeleteDocument, currentUser }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [fileToUpload, setFileToUpload] = useState<File | null>(null);

  if (!project) return <div>Project not found. <button onClick={onBack}>Go Back</button></div>;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFileToUpload(e.target.files[0]);
    }
  };

  const handleUpload = () => {
    if (fileToUpload) {
      onAddDocument(project.id, fileToUpload);
      setFileToUpload(null);
      setIsModalOpen(false);
    }
  };

  const exportToCSV = () => {
    const headers = ["Name", "Type", "Size (Bytes)", "Uploaded At"];
    const rows = documents.map(doc => [
        `"${doc.name.replace(/"/g, '""')}"`,
        doc.type,
        doc.size,
        new Date(doc.uploadedAt).toLocaleString()
    ]);

    const csvContent = "data:text/csv;charset=utf-g," 
        + headers.join(",") + "\n" 
        + rows.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${project.name}_documents.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <button onClick={onBack} className="flex items-center space-x-2 text-text-secondary hover:text-text-primary mb-2">
            <ArrowLeftIcon className="w-5 h-5" />
            <span>Back to Projects</span>
          </button>
          <h2 className="text-3xl font-bold text-text-primary">{project.name}</h2>
          <p className="text-text-secondary">{project.description}</p>
        </div>
        <button onClick={exportToCSV} className="flex items-center space-x-2 bg-secondary text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors">
            <CsvIcon className="w-5 h-5"/>
            <span>Export CSV</span>
        </button>
      </div>

      <div className="bg-surface rounded-lg shadow-md overflow-hidden">
        <div className="min-w-full">
          {documents.length > 0 ? (
            documents.map((doc, index) => (
              <DocumentRow 
                key={doc.id}
                document={doc}
                onDelete={() => onDeleteDocument(doc.id)}
                isLast={index === documents.length - 1}
                canDelete={currentUser.role === UserRole.Admin || currentUser.role === UserRole.User}
              />
            ))
          ) : (
            <div className="text-center p-12 text-text-secondary">
              <DocumentIcon className="w-16 h-16 mx-auto text-gray-600"/>
              <h3 className="mt-4 text-xl font-semibold">No documents yet</h3>
              <p className="mt-1">Upload the first document to this project.</p>
            </div>
          )}
        </div>
      </div>

      <button onClick={() => setIsModalOpen(true)} className="fixed bottom-10 right-10 bg-secondary text-white p-4 rounded-full shadow-lg hover:bg-emerald-600 transition-transform hover:scale-110">
          <UploadIcon className="w-8 h-8" />
      </button>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Upload Document">
        <div className="space-y-4">
          <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
            <input type="file" id="file-upload" className="hidden" onChange={handleFileChange} />
            <label htmlFor="file-upload" className="cursor-pointer text-primary hover:underline">
              {fileToUpload ? fileToUpload.name : 'Choose a file'}
            </label>
            <p className="text-xs text-text-secondary mt-1">PNG, JPG, PDF, DOCX, etc.</p>
          </div>
          <button onClick={handleUpload} disabled={!fileToUpload} className="w-full py-2 bg-secondary text-white rounded-md hover:bg-emerald-600 disabled:bg-gray-500 disabled:cursor-not-allowed">Upload</button>
        </div>
      </Modal>
    </div>
  );
};

interface DocumentRowProps {
  document: Document;
  onDelete: () => void;
  isLast: boolean;
  canDelete: boolean;
}
const DocumentRow: React.FC<DocumentRowProps> = ({ document, onDelete, isLast, canDelete }) => (
  <div className={`flex items-center p-4 ${!isLast ? 'border-b border-border' : ''} hover:bg-gray-800 transition-colors`}>
    <DocumentIcon className="w-6 h-6 text-secondary mr-4 flex-shrink-0" />
    <div className="flex-1 grid grid-cols-12 gap-4 items-center">
      <div className="col-span-4 font-medium text-text-primary truncate" title={document.name}>{document.name}</div>
      <div className="col-span-3 text-sm text-text-secondary truncate">{document.type}</div>
      <div className="col-span-2 text-sm text-text-secondary">{(document.size / 1024).toFixed(2)} KB</div>
      <div className="col-span-2 text-sm text-text-secondary">{new Date(document.uploadedAt).toLocaleDateString()}</div>
      <div className="col-span-1 flex justify-end space-x-3 text-gray-400">
        <a href={document.fileDataUrl} target="_blank" rel="noopener noreferrer" className="hover:text-primary" title="View">
          <EyeIcon className="w-5 h-5"/>
        </a>
        <a href={document.fileDataUrl} download={document.name} className="hover:text-secondary" title="Download">
          <DownloadIcon className="w-5 h-5" />
        </a>
        {canDelete && (
          <button onClick={onDelete} className="hover:text-red-500" title="Delete">
            <TrashIcon className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  </div>
);
