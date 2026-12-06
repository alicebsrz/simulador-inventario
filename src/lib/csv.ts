/**
 * Utilitários para gerar arquivos CSV compatíveis com o Excel em pt-BR:
 * separador ";", BOM UTF-8, números com vírgula decimal e escaping de campos.
 */

export function escaparCampoCsv(valor: string): string {
  const precisaAspas = /[;"\n\r]/.test(valor);
  if (!precisaAspas) return valor;
  return `"${valor.replace(/"/g, '""')}"`;
}

export function formatarNumeroCsvBR(valor: number): string {
  return valor.toFixed(2).replace(".", ",");
}

export function montarCsv(colunas: string[], linhas: string[][]): string {
  const cabecalho = colunas.join(";");
  const corpo = linhas.map((linha) => linha.map(escaparCampoCsv).join(";")).join("\r\n");
  return `\uFEFF${cabecalho}\r\n${corpo}`;
}

export function baixarCsv(conteudo: string, nomeArquivo: string) {
  const blob = new Blob([conteudo], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function dataParaSufixoArquivo(data: Date = new Date()): string {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}
