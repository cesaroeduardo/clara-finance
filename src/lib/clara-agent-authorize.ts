export function claraReplyAsksAuthorization(text: string) {
  return /\b(autoriza|autorizo|posso (?:apagar|criar|editar|gravar|marcar|mudar|aplicar)|confirma(?:r)? (?:a|essa|esta)|peço (?:sua )?autoriza)/i.test(
    text,
  );
}
