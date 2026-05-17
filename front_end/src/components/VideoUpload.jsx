import React, { useState, useRef } from 'react';
import { Video, Upload, X, CheckCircle2, AlertCircle, Loader } from 'lucide-react';

const VideoUpload = ({ onVideoProcessed, onCancel }) => {
    const [selectedFile, setSelectedFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [error, setError] = useState(null);
    const fileInputRef = useRef(null);
    const [videoId, setVideoId] = useState(null);

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (!file.type.startsWith('video/')) {
                setError('Please select a video file');
                return;
            }
            setSelectedFile(file);
            setError(null);
            // Create preview
            const url = URL.createObjectURL(file);
            setPreview(url);
        }
    };

    const handleUpload = async () => {
        if (!selectedFile) return;

        setUploading(true);
        setError(null);
        setUploadProgress(0);

        try {
            const formData = new FormData();
            formData.append('file', selectedFile);

            const xhr = new XMLHttpRequest();
            
            xhr.upload.addEventListener('progress', (e) => {
                if (e.lengthComputable) {
                    const percentComplete = (e.loaded / e.total) * 100;
                    setUploadProgress(percentComplete);
                }
            });

            xhr.addEventListener('load', async () => {
                if (xhr.status === 200) {
                    const response = JSON.parse(xhr.responseText);
                    if (response.success) {
                        setVideoId(response.video_id);
                        setUploading(false);
                        // Auto-analyze after upload
                        handleAnalyze(response.video_id);
                    } else {
                        setError(response.detail || 'Upload failed');
                        setUploading(false);
                    }
                } else {
                    const errorData = JSON.parse(xhr.responseText);
                    setError(errorData.detail || 'Upload failed');
                    setUploading(false);
                }
            });

            xhr.addEventListener('error', () => {
                setError('Network error during upload');
                setUploading(false);
            });

            xhr.open('POST', '/api/video/upload');
            xhr.send(formData);

        } catch (err) {
            setError(`Upload error: ${err.message}`);
            setUploading(false);
        }
    };

    const handleAnalyze = async (vidId = null) => {
        const idToAnalyze = vidId || videoId;
        if (!idToAnalyze) return;

        setAnalyzing(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append('video_id', idToAnalyze);

            const response = await fetch('/api/video/analyze', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                setAnalysisResult(data.analysis);
                if (onVideoProcessed) {
                    onVideoProcessed({
                        video_id: idToAnalyze,
                        analysis: data.analysis,
                        frames_extracted: data.frames_extracted
                    });
                }
            } else {
                setError(data.detail || 'Analysis failed');
            }
        } catch (err) {
            setError(`Analysis error: ${err.message}`);
        } finally {
            setAnalyzing(false);
        }
    };

    const handleReset = () => {
        setSelectedFile(null);
        setPreview(null);
        setUploadProgress(0);
        setAnalysisResult(null);
        setError(null);
        setVideoId(null);
        setUploading(false);
        setAnalyzing(false);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <div style={{
            background: 'white',
            borderRadius: '15px',
            padding: '25px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            maxWidth: '600px',
            margin: '0 auto'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, fontSize: '20px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Video size={24} color="var(--primary-blue)" />
                    Upload Video
                </h3>
                {onCancel && (
                    <button
                        onClick={onCancel}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                    >
                        <X size={20} />
                    </button>
                )}
            </div>

            {error && (
                <div style={{
                    background: '#fff5f5',
                    border: '1px solid #ffc9c9',
                    borderRadius: '8px',
                    padding: '12px',
                    marginBottom: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                }}>
                    <AlertCircle size={18} color="#ff4b4b" />
                    <span style={{ color: '#862e2e', fontSize: '14px' }}>{error}</span>
                </div>
            )}

            {!selectedFile ? (
                <div
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                        border: '2px dashed var(--gray-medium)',
                        borderRadius: '12px',
                        padding: '40px',
                        textAlign: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        background: 'var(--light-blue)'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--primary-blue)'}
                    onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--gray-medium)'}
                >
                    <Upload size={48} color="var(--primary-blue)" style={{ marginBottom: '15px' }} />
                    <p style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>Click to select video</p>
                    <p style={{ fontSize: '14px', color: 'var(--text-light)' }}>Supports MP4, MOV, AVI (Max 100MB)</p>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="video/*"
                        onChange={handleFileSelect}
                        style={{ display: 'none' }}
                    />
                </div>
            ) : (
                <div>
                    {preview && (
                        <div style={{ marginBottom: '20px' }}>
                            <video
                                src={preview}
                                controls
                                style={{
                                    width: '100%',
                                    borderRadius: '10px',
                                    maxHeight: '300px',
                                    background: '#000'
                                }}
                            />
                        </div>
                    )}

                    {uploading && (
                        <div style={{ marginBottom: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                <Loader size={18} className="spin" />
                                <span style={{ fontSize: '14px' }}>Uploading... {Math.round(uploadProgress)}%</span>
                            </div>
                            <div style={{
                                width: '100%',
                                height: '8px',
                                background: 'var(--gray-medium)',
                                borderRadius: '4px',
                                overflow: 'hidden'
                            }}>
                                <div style={{
                                    width: `${uploadProgress}%`,
                                    height: '100%',
                                    background: 'var(--primary-blue)',
                                    transition: 'width 0.3s ease'
                                }} />
                            </div>
                        </div>
                    )}

                    {analyzing && !uploading && (
                        <div style={{
                            background: 'var(--light-blue)',
                            padding: '15px',
                            borderRadius: '10px',
                            marginBottom: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}>
                            <Loader size={18} className="spin" />
                            <span style={{ fontSize: '14px' }}>Analyzing video for civic issues...</span>
                        </div>
                    )}

                    {analysisResult && (
                        <div style={{
                            background: '#f0fdf4',
                            border: '1px solid #86efac',
                            borderRadius: '10px',
                            padding: '20px',
                            marginBottom: '20px'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                                <CheckCircle2 size={20} color="#22c55e" />
                                <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>Analysis Complete</h4>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                                <div>
                                    <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>Issue Type</span>
                                    <p style={{ margin: '4px 0 0 0', fontSize: '16px', fontWeight: 600 }}>
                                        {analysisResult.primary_issue || 'Unknown'}
                                    </p>
                                </div>
                                <div>
                                    <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>Severity</span>
                                    <p style={{ margin: '4px 0 0 0', fontSize: '16px', fontWeight: 600 }}>
                                        {analysisResult.severity || 'Medium'}
                                    </p>
                                </div>
                                <div>
                                    <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>Confidence</span>
                                    <p style={{ margin: '4px 0 0 0', fontSize: '16px', fontWeight: 600 }}>
                                        {Math.round(analysisResult.confidence * 100)}%
                                    </p>
                                </div>
                                <div>
                                    <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>Detections</span>
                                    <p style={{ margin: '4px 0 0 0', fontSize: '16px', fontWeight: 600 }}>
                                        {analysisResult.total_detections || 0}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '10px' }}>
                        {!uploading && !analyzing && !analysisResult && (
                            <>
                                <button
                                    onClick={handleUpload}
                                    style={{
                                        flex: 1,
                                        padding: '12px 24px',
                                        background: 'var(--primary-blue)',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        fontSize: '14px',
                                        fontWeight: 600,
                                        cursor: 'pointer'
                                    }}
                                >
                                    Upload & Analyze
                                </button>
                                <button
                                    onClick={handleReset}
                                    style={{
                                        padding: '12px 24px',
                                        background: 'var(--gray-medium)',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        fontSize: '14px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Change Video
                                </button>
                            </>
                        )}
                        {analysisResult && (
                            <button
                                onClick={handleReset}
                                style={{
                                    width: '100%',
                                    padding: '12px 24px',
                                    background: 'var(--primary-blue)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '8px',
                                    fontSize: '14px',
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                }}
                            >
                                Upload Another Video
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default VideoUpload;

