"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  ShieldCheck, Users, Server, Wallet,
  Clock, LayoutDashboard, LogOut, UserPlus
} from "lucide-react";

export default function Home() {
  const [session, setSession] = useState(null);
  const [admin, setAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [menu, setMenu] = useState("Dashboard");
  const [clientes, setClientes] = useState([]);
  const [nome, setNome] = useState("");
  const [usuario, setUsuario] = useState("");
  const [dias, setDias] = useState(30);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(
      (_, s) => {
        setAdmin(false);
        setClientes([]);
        setSession(s);
      }
    );
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let ativo = true;

    supabase.rpc("is_admin").then(({data,error}) => {
      if (!ativo) return;
      setAdmin(data === true && !error);
      if (data === true && !error) carregar();
      else setErro("Acesso negado");
    });

    return () => { ativo = false; };
  }, [session]);

  async function carregar() {
    const {data,error} = await supabase
      .from("clientes").select("*");

    if (error) setErro(error.message);
    else setClientes(data || []);
  }

  async function entrar(e) {
    e.preventDefault();
    setErro("");

    const {error} = await supabase.auth
      .signInWithPassword({
        email,
        password: senha
      });

    if (error) setErro(error.message);
    else setSenha("");
  }

  async function criar(e) {
    e.preventDefault();

    const vencimento = new Date();
    vencimento.setDate(
      vencimento.getDate() + Number(dias)
    );

    const {error} = await supabase
      .from("clientes").insert({
        nome: nome.trim(),
        usuario_ssh: usuario.trim(),
        vencimento: vencimento.toISOString(),
        status: "pendente"
      });

    if (error) return setErro(error.message);

    setNome("");
    setUsuario("");
    setErro("");
    await carregar();
    setMenu("Clientes SSH");
  }

  async function excluir(id) {
    if (!confirm("Excluir este cadastro?")) return;

    const {error} = await supabase
      .from("clientes").delete().eq("id",id);

    if (error) return setErro(error.message);
    carregar();
  }

  async function renovar(cliente) {
    const data = new Date(Math.max(
      Date.now(),
      new Date(cliente.vencimento).getTime()
    ));

    data.setDate(data.getDate() + 30);

    const {error} = await supabase
      .from("clientes")
      .update({vencimento:data.toISOString()})
      .eq("id",cliente.id);

    if (error) return setErro(error.message);
    carregar();
  }

  async function sair() {
    const {error} = await supabase.auth.signOut();
    if (error) return setErro(error.message);

    setAdmin(false);
    setClientes([]);
    setSession(null);
    setErro("");
  }

  if (!session) return (
    <div className="login-page">
      <form className="login-card" onSubmit={entrar}>
        <div className="logo">
          <ShieldCheck size={38}/>
          TITAN VPN PRO
        </div>

        <h2>Acesso administrativo</h2>
        <p className="subtitle">MisterCloud</p>

        <input type="email"
          placeholder="E-mail"
          value={email}
          required
          onChange={e=>setEmail(e.target.value)}
        />

        <input type="password"
          placeholder="Senha"
          value={senha}
          required
          onChange={e=>setSenha(e.target.value)}
        />

        <p style={{color:"#f87171"}}>{erro}</p>

        <button className="btn">
          Entrar no painel
        </button>
      </form>
    </div>
  );

  if (!admin) return (
    <div className="login-page">
      <div className="login-card">
        <p>{erro || "Verificando acesso..."}</p>
        <button className="btn" onClick={sair}>
          Sair
        </button>
      </div>
    </div>
  );

  const menus = [
    ["Dashboard",LayoutDashboard],
    ["Clientes SSH",Users],
    ["Novo cliente",UserPlus],
    ["Servidores",Server],
    ["Financeiro",Wallet],
    ["Testes gratis",Clock]
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <ShieldCheck/> TITAN VPN
        </div>

        <nav className="menu">
          {menus.map(([titulo,Icon])=>(
            <button key={titulo}
              className={menu===titulo?"active":""}
              onClick={()=>{
                setErro("");
                setMenu(titulo);
              }}>
              <Icon size={20}/> {titulo}
            </button>
          ))}

          <button onClick={sair}>
            <LogOut size={20}/> Sair
          </button>
        </nav>
      </aside>

      <main className="main">
        <header className="header">
          <div>
            <h1>{menu}</h1>
            <p className="subtitle">
              TITAN VPN PRO | MisterCloud
            </p>
          </div>
        </header>

        {erro && <p className="panel">{erro}</p>}

        {menu==="Dashboard" && (
          <>
            <div className="stats">
              <div className="card">
                <Users color="#a78bfa"/>
                <h3>Total de clientes</h3>
                <div className="value">
                  {clientes.length}
                </div>
              </div>

              <div className="card">
                <Clock color="#f87171"/>
                <h3>Vencidos</h3>
                <div className="value">
                  {clientes.filter(c=>
                    new Date(c.vencimento)<=new Date()
                  ).length}
                </div>
              </div>

              <div className="card">
                <Server color="#4ade80"/>
                <h3>Integracao SSH</h3>
                <p className="subtitle">Pendente</p>
              </div>

              <div className="card">
                <Wallet color="#38bdf8"/>
                <h3>Financeiro</h3>
                <p className="subtitle">Em breve</p>
              </div>
            </div>

            <div className="panel">
              <h2>Acesso rapido</h2>
              <br/>
              <button className="btn"
                onClick={()=>setMenu("Novo cliente")}>
                + Cadastrar cliente
              </button>
            </div>
          </>
        )}

        {menu==="Novo cliente" && (
          <div className="panel">
            <h2>Novo cadastro SSH</h2>

            <form onSubmit={criar}>
              <input placeholder="Nome do cliente"
                value={nome} required
                onChange={e=>setNome(e.target.value)}
              />

              <input placeholder="Usuario SSH"
                value={usuario} required
                onChange={e=>setUsuario(e.target.value)}
              />

              <label>Validade em dias</label>

              <input type="number" min="1" max="365"
                value={dias} required
                onChange={e=>setDias(e.target.value)}
              />

              <button className="btn">
                Cadastrar cliente
              </button>
            </form>
          </div>
        )}

        {menu==="Clientes SSH" && (
          <div className="panel">
            <h2>Clientes cadastrados</h2>
            <br/>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Usuario</th>
                    <th>Vencimento</th>
                    <th>Status</th>
                    <th>Acoes</th>
                  </tr>
                </thead>

                <tbody>
                  {clientes.map(c=>(
                    <tr key={c.id}>
                      <td>{c.nome}</td>
                      <td>{c.usuario_ssh}</td>
                      <td>
                        {new Date(c.vencimento)
                          .toLocaleDateString("pt-BR")}
                      </td>
                      <td>
                        <span className="status pendente">
                          {new Date(c.vencimento)<=new Date()
                            ?"Vencido":c.status}
                        </span>
                      </td>
                      <td>
                        <button className="btn"
                          onClick={()=>renovar(c)}>
                          Renovar
                        </button>
                        {" "}
                        <button className="btn"
                          onClick={()=>excluir(c.id)}>
                          Excluir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!clientes.length && (
              <p className="subtitle">
                Nenhum cliente cadastrado.
              </p>
            )}
          </div>
        )}

        {["Servidores","Financeiro","Testes gratis"]
          .includes(menu) && (
          <div className="panel">
            <h2>{menu}</h2>
            <p className="subtitle">
              Modulo em desenvolvimento.
            </p>
          </div>
        )}

      </main>
    </div>
  );
            }
