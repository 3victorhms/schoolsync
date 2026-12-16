import { Component, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { notificationsOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { NotificacaoService } from 'src/app/services/notificacao.service';

// sino com o número de notificações não lidas, no cabeçalho das abas do celular
// (no computador as notificações ficam no menu lateral)
@Component({
  selector: 'app-botao-notificacoes',
  templateUrl: './botao-notificacoes.component.html',
  styleUrls: ['./botao-notificacoes.component.scss'],
  standalone: true,
  imports: [IonIcon, RouterLink],
})
export class BotaoNotificacoesComponent implements OnInit, OnDestroy {
  naoLidas = 0;
  private inscricao?: Subscription;

  constructor(private notificacaoService: NotificacaoService) {
    addIcons({ notificationsOutline });
  }

  ngOnInit() {
    this.inscricao = this.notificacaoService.naoLidas$.subscribe(quantidade => this.naoLidas = quantidade);
    // se o app abriu direto numa aba que não é o Início, o contador ainda não foi carregado.
    // o conectar() não faz nada se o stream já estiver aberto
    this.notificacaoService.conectar();
  }

  ngOnDestroy() {
    this.inscricao?.unsubscribe();
  }

  get rotulo(): string {
    if (this.naoLidas === 0) return 'Abrir notificações';
    return `Abrir notificações, ${this.naoLidas} ${this.naoLidas === 1 ? 'não lida' : 'não lidas'}`;
  }
}
