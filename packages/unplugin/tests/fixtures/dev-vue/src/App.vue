<script setup lang="ts">
import { chunk } from 'es-toolkit';
import { map } from 'lodash';

const rows: number[][] = chunk([1, 2, 3], 2);
</script>

<template>
  <p v-for="row in map(rows, 'length')" :key="row">{{ row }}</p>
</template>
