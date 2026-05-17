import React, { useState } from 'react';
import { Mic, CheckCircle2, AlertCircle, X, Edit2 } from 'lucide-react';

const VoiceConfirmation = ({ transcriptionData, onConfirm, onCancel, onEdit }) => {
    const [editedData, setEditedData] = useState({
        issue_type: transcriptionData?.extracted_data?.issue_type || '',
        location: transcriptionData?.extracted_data?.location || '',
        severity: transcriptionData?.extracted_data?.severity || 'Medium',
        description: transcriptionData?.transcription?.original_text || ''
    });

    const needsConfirmation = transcriptionData?.extracted_data?.confidence_score < 0.6;

    const handleConfirm = () => {
        if (onConfirm) {
            onConfirm({
                ...transcriptionData,
                extracted_data: {
                    ...transcriptionData.extracted_data,
                    ...editedData
                }
            });
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
        }}>
            <div style={{
                background: 'white',
                borderRadius: '15px',
                padding: '30px',
                maxWidth: '600px',
                width: '100%',
                maxHeight: '90vh',
                overflowY: 'auto',
                boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Mic color="var(--primary-blue)" />
                        Review Transcription
                    </h2>
                    {onCancel && (
                        <button
                            onClick={onCancel}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
                        >
                            <X size={20} />
                        </button>
                    )}
                </div>

                {needsConfirmation && (
                    <div style={{
                        background: '#fff9db',
                        border: '1px solid #fab005',
                        borderRadius: '8px',
                        padding: '12px',
                        marginBottom: '20px',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px'
                    }}>
                        <AlertCircle size={18} color="#f08c00" />
                        <div>
                            <strong style={{ fontSize: '14px', color: '#f08c00' }}>Low Confidence Detected</strong>
                            <p style={{ fontSize: '12px', color: '#856404', margin: '4px 0 0 0' }}>
                                Confidence: {Math.round(transcriptionData?.extracted_data?.confidence_score * 100)}%.
                                Please review and confirm the extracted information.
                            </p>
                        </div>
                    </div>
                )}

                <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                        Original Transcription
                    </label>
                    <div style={{
                        background: 'var(--light-blue)',
                        padding: '15px',
                        borderRadius: '8px',
                        fontSize: '15px',
                        lineHeight: '1.5',
                        border: '1px solid var(--gray-medium)'
                    }}>
                        {transcriptionData?.transcription?.original_text || 'No transcription'}
                    </div>
                    {transcriptionData?.transcription?.translated_text && (
                        <div style={{ marginTop: '10px' }}>
                            <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>Translated: </span>
                            <span style={{ fontSize: '14px', fontStyle: 'italic' }}>
                                {transcriptionData.transcription.translated_text}
                            </span>
                        </div>
                    )}
                    <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-light)' }}>
                        Language: {transcriptionData?.transcription?.language_name || 'Unknown'}
                        ({Math.round((transcriptionData?.transcription?.confidence || 0) * 100)}% confidence)
                    </div>
                </div>

                <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                        Issue Type
                    </label>
                    <select
                        value={editedData.issue_type}
                        onChange={(e) => setEditedData({ ...editedData, issue_type: e.target.value })}
                        style={{
                            width: '100%',
                            padding: '10px',
                            borderRadius: '8px',
                            border: '1px solid var(--gray-medium)',
                            fontSize: '14px'
                        }}
                    >
                        <option value="">Select issue type</option>
                        <option value="Pothole">Pothole</option>
                        <option value="Road Crack">Road Crack</option>
                        <option value="Damaged Road">Damaged Road</option>
                        <option value="Waste Management">Garbage / Waste</option>
                        <option value="Water Supply Issue">Water Leak / Supply</option>
                        <option value="Drainage Issue">Drainage / Sewage Issue</option>
                        <option value="Streetlight Issue">Streetlight Issue</option>
                        <option value="Traffic Issue">Traffic Issue</option>
                        <option value="Electrical Issue">Electrical Issue</option>
                        <option value="General Complaint">General Complaint</option>
                    </select>
                </div>

                <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                        Location
                    </label>
                    <input
                        type="text"
                        value={editedData.location}
                        onChange={(e) => setEditedData({ ...editedData, location: e.target.value })}
                        placeholder="Enter location"
                        style={{
                            width: '100%',
                            padding: '10px',
                            borderRadius: '8px',
                            border: '1px solid var(--gray-medium)',
                            fontSize: '14px'
                        }}
                    />
                </div>

                <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                        Severity
                    </label>
                    <select
                        value={editedData.severity}
                        onChange={(e) => setEditedData({ ...editedData, severity: e.target.value })}
                        style={{
                            width: '100%',
                            padding: '10px',
                            borderRadius: '8px',
                            border: '1px solid var(--gray-medium)',
                            fontSize: '14px'
                        }}
                    >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical</option>
                    </select>
                </div>

                <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                        Description
                    </label>
                    <textarea
                        value={editedData.description}
                        onChange={(e) => setEditedData({ ...editedData, description: e.target.value })}
                        placeholder="Issue description"
                        rows={4}
                        style={{
                            width: '100%',
                            padding: '10px',
                            borderRadius: '8px',
                            border: '1px solid var(--gray-medium)',
                            fontSize: '14px',
                            fontFamily: 'inherit',
                            resize: 'vertical'
                        }}
                    />
                </div>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                    {onCancel && (
                        <button
                            onClick={onCancel}
                            style={{
                                padding: '10px 20px',
                                background: 'var(--gray-medium)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '14px',
                                cursor: 'pointer'
                            }}
                        >
                            Cancel
                        </button>
                    )}
                    <button
                        onClick={handleConfirm}
                        disabled={!editedData.issue_type || !editedData.location}
                        style={{
                            padding: '10px 24px',
                            background: editedData.issue_type && editedData.location ? 'var(--primary-blue)' : 'var(--gray-medium)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '14px',
                            fontWeight: 600,
                            cursor: editedData.issue_type && editedData.location ? 'pointer' : 'not-allowed',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}
                    >
                        <CheckCircle2 size={16} />
                        Confirm & Submit
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VoiceConfirmation;

