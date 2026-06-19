import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Sequence, AlignmentResult, GCContent, PhyloNode } from '../types';
import {
  needlemanWunsch,
  smithWaterman,
  calculateGCContent,
  calculateDistanceMatrix,
  buildNJTree,
  MOCK_SEQUENCES
} from '../utils/alignment';

export const useSequenceStore = defineStore('sequence', () => {
  const sequences = ref<Sequence[]>([]);
  const alignmentResult = ref<AlignmentResult | null>(null);
  const currentAlgorithm = ref<'nw' | 'sw'>('nw');
  const gcData = ref<GCContent[]>([]);
  const phyloTree = ref<PhyloNode | null>(null);
  const selectedSeq1 = ref<string>('');
  const selectedSeq2 = ref<string>('');
  const lastAlignmentSeq1 = ref<string>('');
  const lastAlignmentSeq2 = ref<string>('');
  const lastGcSeqId = ref<string>('');

  const alignmentIdentity = computed(() => {
    return alignmentResult.value ? alignmentResult.value.identity : 0;
  });

  const alignmentScore = computed(() => {
    return alignmentResult.value ? alignmentResult.value.score : 0;
  });

  function addSequence(id: string, name: string, data: string) {
    sequences.value.push({
      id,
      name,
      data: data.toUpperCase().replace(/[^ACGT]/g, ''),
      length: data.length
    });
  }

  function removeSequence(id: string) {
    sequences.value = sequences.value.filter(s => s.id !== id);
  }

  function runAlignment(seq1Id: string, seq2Id: string, algorithm: 'nw' | 'sw') {
    const s1 = sequences.value.find(s => s.id === seq1Id);
    const s2 = sequences.value.find(s => s.id === seq2Id);

    if (!s1 || !s2) return;

    currentAlgorithm.value = algorithm;
    lastAlignmentSeq1.value = seq1Id;
    lastAlignmentSeq2.value = seq2Id;

    if (algorithm === 'nw') {
      alignmentResult.value = needlemanWunsch(s1.data, s2.data);
    } else {
      alignmentResult.value = smithWaterman(s1.data, s2.data);
    }
  }

  function loadMockSequences() {
    sequences.value = [];
    for (const mock of MOCK_SEQUENCES) {
      addSequence(mock.id, mock.name, mock.data);
    }
    selectedSeq1.value = MOCK_SEQUENCES[0].id;
    selectedSeq2.value = MOCK_SEQUENCES[1].id;
  }

  function buildTree() {
    if (sequences.value.length < 2) return;

    const seqData = sequences.value.map(s => ({ name: s.name, data: s.data }));
    const distMatrix = calculateDistanceMatrix(seqData);
    const names = sequences.value.map(s => s.name);
    phyloTree.value = buildNJTree(distMatrix, names);
  }

  function analyzeGC(seqId: string, windowSize: number) {
    const seq = sequences.value.find(s => s.id === seqId);
    if (!seq) return;
    lastGcSeqId.value = seqId;
    gcData.value = calculateGCContent(seq.data, windowSize);
  }

  function analyzeGcFromAlignment(seqIndex: 1 | 2, windowSize: number = 50) {
    const seqId = seqIndex === 1 ? lastAlignmentSeq1.value : lastAlignmentSeq2.value;
    if (!seqId) return;
    analyzeGC(seqId, windowSize);
    return seqId;
  }

  function buildTreeFromAlignment() {
    if (!lastAlignmentSeq1.value || !lastAlignmentSeq2.value) return;
    const seqIds = [lastAlignmentSeq1.value, lastAlignmentSeq2.value];
    const selectedSeqs = sequences.value.filter(s => seqIds.includes(s.id));
    if (selectedSeqs.length < 2) return;

    const seqData = selectedSeqs.map(s => ({ name: s.name, data: s.data }));
    const distMatrix = calculateDistanceMatrix(seqData);
    const names = selectedSeqs.map(s => s.name);
    phyloTree.value = buildNJTree(distMatrix, names);
    return seqIds;
  }

  const hasAlignmentResult = computed(() => {
    return alignmentResult.value !== null && lastAlignmentSeq1.value && lastAlignmentSeq2.value;
  });

  const lastAlignmentSeqNames = computed(() => {
    const s1 = sequences.value.find(s => s.id === lastAlignmentSeq1.value);
    const s2 = sequences.value.find(s => s.id === lastAlignmentSeq2.value);
    return {
      seq1Name: s1?.name || '',
      seq2Name: s2?.name || ''
    };
  });

  return {
    sequences,
    alignmentResult,
    currentAlgorithm,
    gcData,
    phyloTree,
    selectedSeq1,
    selectedSeq2,
    lastAlignmentSeq1,
    lastAlignmentSeq2,
    lastGcSeqId,
    alignmentIdentity,
    alignmentScore,
    hasAlignmentResult,
    lastAlignmentSeqNames,
    addSequence,
    removeSequence,
    runAlignment,
    loadMockSequences,
    buildTree,
    analyzeGC,
    analyzeGcFromAlignment,
    buildTreeFromAlignment
  };
});
